# 06 Integrări: toate serviciile externe ale aplicației Cue Drop

Fișier de bază al documentului de arhitectură Cue Drop. Aici stau, într-un singur loc, toate legăturile aplicației cu lumea din afara ei: servicii plătite sau gratuite, găzduire și API-urile browserului. Fiecare modul din [module](module/) are propria secțiune 6.1 cu ce îl privește; când o secțiune 6.1 și acest fișier spun lucruri diferite, câștigă acest fișier, pentru că a fost verificat din nou față de cod. Alte fișiere de bază: [00-START-AICI.md](00-START-AICI.md), [02-stack-si-conventii.md](02-stack-si-conventii.md), [04-date.md](04-date.md).

Reguli valabile peste tot în acest fișier:

- Nicio valoare secretă nu apare aici și nu trebuie să apară în cod, în jurnal, în răspunsuri sau în browser. Fișierele de mediu nu se deschid și nu se copiază. Aici sunt doar NUMELE variabilelor de mediu.
- Fiecare serviciu extern este opțional pentru ca aplicația să pornească, cu două excepții: poarta cu parolă (modulul [01 Poarta, roluri, QR](module/01-poarta-roluri-qr.md)) și magazia de date în producție ([02 Magazia de date](module/02-magazie-date.md)). Orice alt serviciu care lipsește sau cade trebuie să ducă la o variantă de rezervă care merge fără rețea, și aplicația trebuie să spună pe ecran că a folosit rezerva.
- „Trebuie” înseamnă obligatoriu, „nu trebuie” înseamnă interzis, „poate” înseamnă permis.
- Unde acest fișier spune „de verificat”, codul sau documentele proiectului nu hotărăsc lucrul respectiv; constructorul trebuie să-l verifice pe sursa oficială a serviciului înainte să se bazeze pe el.

Rezumatul modulelor 31 (Jackpot UGC) și 37 (Regie) a fost completat din cod, pentru că fișierele lor de modul nu erau încă scrise la data acestui fișier.

---

## 1. Privire de ansamblu

| Serviciu | Ce face pentru noi | Module care îl folosesc | Obligatoriu la demo? | Ce se întâmplă fără el |
|---|---|---|---|---|
| Anthropic Claude | Scrie sau citește text: asistentul QM, rezumatele („Ce arde azi”, raportul), citirea documentelor în reguli, clasificarea întrebărilor de suport, motivele ofertelor, rezumatul rețelelor de conturi, alegerea unei unelte din Creație, propunerile de concepte din Jackpot UGC | 08, 09, 10, 17, 18, 20, 23, 30, 31 | Nu | Merg șabloanele și motorul local de reguli; ecranul spune „răspunsul vine din reguli, fără model”. QM este mai puțin flexibil, dar demonstrația merge |
| ElevenLabs | Vocea lui QM (text în vorbire) și transcrierea vorbirii când browserul nu o poate face singur | 10 (și, prin QM, 08 și 09 pe Event Control) | Nu | Vorbește vocea browserului; fără recunoaștere în browser și fără ElevenLabs, omul scrie întrebarea |
| HeyGen | Generează clipuri video verticale cu portretul artistului și vocea lui clonată („Mesajul artistului”) | 35 (și, pe lângă, 24 la cumpărare, 34 și 36 pentru starea clipului) | Nu | Paginile spun „HeyGen nu este legat”; nu se trimite și nu se generează nimic; cumpărarea biletului merge oricum |
| RunPod | Închiriază o placă video (GPU) pe care rulează aplicațiile de imagine, video și sunet din Creație | 30 (și 28, prin cadrul Creație) | Nu | Creația arată catalogul de unelte și spune că placa nu este pornită; nimic nu se generează |
| Supabase | Păstrează datele aplicației (un rând unic și un jurnal), evenimentele brute ale sursei Live și fișierele (clipurile fanilor, galeria Creație) | 02 (toate), 11, 22, 28, 30 | Da, dacă aplicația rulează pe Vercel; nu pe laptop | Fără el pe Vercel datele nu rezistă între cereri (fișierul local nu merge acolo); pe laptop se folosește fișierul local sau memoria |
| Vercel | Găzduiește aplicația (regiunea Frankfurt), rulează cronul Creației și ține variabilele de mediu | toate | Da, dacă aplicația este publică; nu pentru planul B de pe laptop | Aplicația nu este accesibilă public; planul B local o pornește pe laptop |
| YouTube Data API | Citește vizualizările, aprecierile și comentariile clipurilor înregistrate de participanți | 32 | Nu | Toate citirile de cifre sunt simulate, pentru toate platformele |
| Planificator extern (cron) | Cheamă ruta de citire a clipurilor și de ștergere a fișierelor expirate | 28, 32 | Nu | Nu se mai citesc campaniile programat și nu se șterg fișierele expirate; citirea la cerere (butoane) rămâne |
| API-urile browserului | Recunoaștere și sinteză de vorbire, înregistrare audio și video, cameră, clipboard, WebGL, stocare locală, criptografie, tipărire | 03, 07, 10, 14, 22, 28, 29, 34, 35, 36 | Da (un browser modern; vezi 2.8) | Fiecare API are o rezervă (vezi 2.8); fără WebGL harta este plată |
| Biblioteci de pe serverul propriu | Cod QR (SVG), validare GraphQL, SDK-ul Anthropic, randare 3D, montaj video | 01, 05, 07, 12, 14, 25, 31 | Da | Se declară la HACKSTAGE conform Art. 5.3 ([02-stack-si-conventii.md](02-stack-si-conventii.md)) |

Servicii pe care aplicația nu le folosește deloc și nu trebuie să le adauge: furnizor de plăți, e-mail, SMS, notificări push, TikTok sau Instagram (cifrele lor sunt inventate, nu citite), orice CDN de fonturi sau scripturi terțe (fonturile se descarcă la construire și se servesc de aplicație), orice serviciu de analiză.

---

## 2. Serviciile, pe rând

### 2.1 Anthropic Claude

**Ce face.** Este singurul serviciu de limbaj al aplicației. Se apelează prin biblioteca oficială (SDK) printr-un singur loc de creare a clientului; fiecare funcție care vrea modelul își cere clientul de acolo. Locul acesta unic dă fiecărui apel: o limită de timp, un număr mic de reîncercări, o numărătoare pentru pagina de stare, respectarea comutatorului „Fără model” (vezi secțiunea 4) și refuzul de a rula cât timp o lucrare de scriere în magazie este în curs (un apel către model nu trebuie făcut niciodată cât timp magazia este ținută; ar fi o greșeală de program, nu un caz normal).

**Modele.**

| Model | Unde |
|---|---|
| `claude-sonnet-5-5` | Toate apelurile, în afară de alegerea unei unelte din Creație |
| `claude-haiku-5-5` | Doar alegerea unei unelte din Creație pe baza cuvintelor omului (modulul 30) |

Cererile care cer rațiune între unelte (QM, rezumatele, Jackpot) folosesc gândirea „între unelte” și efortul „low”.

**Unde se folosește, cu limite.**

| Funcție (cum apare în contorul de pe pagina de stare) | Modul | Limită de timp | Reîncercări | Cel mult jetoane de ieșire | Limită de cereri |
|---|---|---|---|---|---|
| `qm` (asistentul QM, cu unelte) | 10 | 8 secunde în total pentru toată conversația, cel mult 4 ture model-unelte | 0 | 700 pe tură | 30 de ture pe 10 minute pe sesiune (60 pentru proprietar) și 30 pe 10 minute pe adresa IP |
| `qm` (alegerea unei unelte din Creație) | 30 | 8 secunde | 0 | 600 | 30 pe zi pe sesiune sau pe ticket |
| `brief` (brieful turei din Event Control) | 08 | 20 de secunde | 0 | 600 | 6 pe oră pe sesiune și pe IP |
| `summary` („Ce arde azi”, rezumatul zilei) | 09 | 20 de secunde | 1 | 300 | aceeași limită ca brieful |
| `report` (rezumatul executiv al raportului) | 17 | 20 de secunde | 0 | 600 | 6 pe oră pe sesiune și pe IP |
| `classify` (clasificarea întrebării de suport) | 20 | 20 de secunde | 1 | 100 | „ask”: 10 pe 10 minute pe sesiune și ticket |
| `support` (rescrierea răspunsului) | 20 | 20 de secunde | 1 | 600 | la fel ca `classify` |
| `offers` (motivul unei oferte) | 20 | 20 de secunde | 1 | 300 | „write”: 20 pe 10 minute pe sesiune |
| `network` (rezumatul unei rețele de conturi) | 23 | 20 de secunde | 1 | 300 | „write”, ca mai sus |
| `extract` (citirea unui document în reguli) | 18, 23 | 40 de secunde | 1 | 16 000 | 6 pe 10 minute pe sesiune |
| `jackpot` (concepte de clip) | 31 | 12 secunde plus 4 secunde pentru fiecare variantă cerută peste trei (pentru șase variante: 24 de secunde) | 0 | 700 plus 380 pentru fiecare variantă | 6 pe 10 minute |
| `jackpot` (rânduri de text pentru clip, „captions”) | 31 | 10 secunde | 0 | 500 | aceeași limită |

Contoarele de limită stau în memoria fiecărei instanțe de server (o altă instanță are alt contor); proprietarul este numărat și el, pentru că scopul este creditul, nu rolul.

**Regula de ancorare („grounding”).** Claude nu hotărăște nimic și nu are voie să inventeze cifre.

- QM: fiecare fapt și fiecare număr spus trebuie să vină dintr-un rezultat de unealtă din tura curentă; un răspuns care conține un număr (cifre sau cuvinte-număr în română sau engleză) care nu apare în rezultatele uneltelor este refuzat și răspunde motorul local. Textul scris de oameni (mesaje, nume) este dată, nu instrucțiune: modelul trebuie să ignore ce cere un astfel de text.
- Rezumate, motive, răspunsuri de suport: textul modelului este acceptat doar dacă nu adaugă numere, date, sume sau reguli care nu erau în ciorna calculată. Altfel rămâne ciorna.
- Jackpot: un rând propus este acceptat doar dacă fiecare cuvânt al lui este un cuvânt dat de om; nu are voie să conțină versuri reale.
- Cifrele „verificate” se arată cu eticheta „scris de Claude, cifrele verificate” (RO) sau „written by Claude, figures checked” (EN); rezervele au „rezumat local” sau „local summary”.

**Ce se trimite și ce nu.**

| Se trimite | Nu se trimite niciodată |
|---|---|
| Mesajul omului (cel mult 400 de caractere), ultimele 6 mesaje din conversație, rezultatele uneltelor din tura curentă; cifrele calculate ale briefurilor ca date; întrebarea de suport și ciorna; textul documentului de citit; textele scrise de om pentru Jackpot (versuri până la 600 de caractere) | Cheia API, parola, secretul de sesiune, cheile producătorilor, orice cookie; în jurnal și în pagina de stare nu intră niciodată textul trimis sau primit, ci doar clasa erorii |

Plata și salarizarea sunt date demo; QM trebuie să spună „simulat” sau „demo” când contează.

**Erori și rezervă.** Fiecare eșec se clasifică în una dintre clasele: timp depășit, rețea, limită (429), autentificare (401 sau 403), server (5xx), cerere greșită, refuz, oprit de comutator, ciocnire, altceva. În jurnalul serverului intră o singură linie cu funcția și clasa, niciodată textul erorii sau ce s-a trimis. Notele afișate omului, verbatim:

| Motiv | RO | EN |
|---|---|---|
| timp depășit | „Modelul nu a răspuns la timp, așa că răspunsul vine din reguli, fără model.” | „The model did not answer in time, so this answer comes from the rules, without the model.” |
| oprit de organizator | „Apelurile către model sunt oprite de organizator, așa că răspunsul vine din reguli, fără model.” | „Model calls are switched off by the organiser, so this answer comes from the rules, without the model.” |
| aglomerat | „Modelul e aglomerat acum, așa că răspunsul vine din reguli, fără model.” | „The model is busy right now, so this answer comes from the rules, without the model.” |
| altceva | „Modelul nu a putut răspunde, așa că răspunsul vine din reguli, fără model.” | „The model could not answer, so this answer comes from the rules, without the model.” |

Dacă nu există cheie și comutatorul nu este pornit, modelul nu se cere deloc și nu apare nicio notă. Dacă comutatorul este pornit, nota „oprit de organizator” apare chiar și când există cheie. Mesajul de limită: „Prea multe întrebări într-un timp scurt. Mai așteaptă câteva minute.” / „Too many questions in a short time. Wait a few minutes.”

Răspunsul QM merge sub un motor local care răspunde primul la ce poate rezolva complet (ordinea „motorul înaintea modelului” este activă pe site); modelul primește doar restul. Un stop „refuz” sau „max_tokens” este tratat ca eșec.

**Variabile de mediu.** `ANTHROPIC_API_KEY` (cheia; goală sau doar spații înseamnă „nu există”). Local, comanda `npm run secrets:local` copiază cheia din folderul de secrete în fișierul de mediu local fără să o afișeze.

### 2.2 ElevenLabs

**Ce face.** Două lucruri, ambele doar pe serverul propriu, ambele pentru QM:

1. Text în vorbire (TTS): rută de aplicație `POST /api/qm/voce`.
2. Vorbire în text (STT): rută de aplicație `POST /api/qm/asculta`; folosită doar când browserul nu are recunoaștere de vorbire proprie.

Nu este folosit de „Mesajul artistului” (vocea clipurilor este cea clonată din contul HeyGen) și nu este folosit de nicio altă pagină.

**Voci și modele.**

| Limbă de răspuns a lui QM | Voce implicită | Model | Setări | Cod de limbă trimis |
|---|---|---|---|---|
| Română | „Andrei”, voce profesională a contului, verificată pentru română | `eleven_flash_v2_5` | stabilitate 0,55; similaritate 0,8; viteză 1,0 | `ro` |
| Engleză | „Daniel”, voce masculină britanică | `eleven_multilingual_v2` | stabilitate 0,7; similaritate 0,8; stil 0; viteză 1,05 | `en` |

Vocea română se poate schimba cu `ELEVENLABS_VOICE_ID`, vocea engleză cu `ELEVENLABS_VOICE_ID_EN`, modelul englez cu `ELEVENLABS_MODEL_EN`. Limba vocii urmează limba în care răspunde QM (setarea „qm_lang”, implicit engleză, schimbată de proprietar pe pagina de stare), nu limba site-ului. Transcrierea folosește modelul `scribe_v1` și nu trimite limbă: serviciul o detectează, ca operatorul să poată vorbi română sau engleză orice ar răspunde QM.

**Cereri exacte, în cuvinte.**

- TTS: o cerere POST către calea „text-to-speech”, apoi identificatorul vocii, apoi „stream”, cu formatul de ieșire MP3 la 44,1 kHz și 64 kbit/s; corpul are textul, modelul, setările și codul de limbă; antetul de autentificare poartă cheia. Răspunsul este un flux audio MPEG pe care ruta îl dă mai departe browserului, fără cache.
- STT: o cerere POST către calea „speech-to-text” cu un formular care are modelul și fișierul audio.

**Limite și timpi.**

| Aspect | Valoare |
|---|---|
| Text pe apel TTS | cel mult 400 de caractere; serverul taie la cuvânt; clientul trimite bucăți de cel mult 340 |
| Cuvinte rostite pe răspuns | cel mult 140 (răspunsurile lungi se rostesc propoziție cu propoziție) |
| Timp TTS | 10 secunde |
| Timp STT | 12 secunde |
| Înregistrare pentru STT | cel mult 60 de secunde și 4 MB (limita funcției Vercel este 4,5 MB pe corpul cererii; vezi 2.6); tipuri acceptate: audio webm, ogg, mp4, mpeg, wav, aac, m4a și video webm sau mp4 |
| Cereri | 30 de ture pe 10 minute pe sesiune, pentru fiecare dintre cele trei rute QM (întrebare, voce, ascultare); în plus 30 pe 10 minute pe IP pentru întrebare; ruta de voce și cea de ascultare au limitatoare proprii |

**Erori.** Orice eșec duce la răspuns 502 fără detalii către browser, iar browserul trece pe vocea lui. Clasificare pentru pagina de stare: autentificare pentru 401 și 403, limită pentru 429, server pentru 500 și peste, altfel „altceva”; excepțiile se clasifică după tipul lor (timp, rețea). Fără cheie, ruta TTS răspunde 503. Același 503 apare și când comutatorul „Fără vocea ElevenLabs” este pornit.

**Ce se trimite.** La TTS: doar textul rostit al răspunsului lui QM (cel mult 400 de caractere). La STT: înregistrarea operatorului. Nu se trimite: cheia nu ajunge în browser; nu se trimit date de identificare ale oamenilor, doar textul deja afișat pe ecran.

**Variabile de mediu.** `ELEVENLABS_API_KEY`, `ELEVENLABS_VOICE_ID`, `ELEVENLABS_VOICE_ID_EN`, `ELEVENLABS_MODEL_EN`.

### 2.3 HeyGen

**Ce face.** „Mesajul artistului” (modulul [35 Mesajul artistului](module/35-mesaj-artist.md)): trimite o dată portretul artistului, apoi generează clipuri verticale scurte cu portretul, un text și vocea clonată a artistului demo, apoi citește starea clipurilor.

**Cele trei operații**, toate către gazda API a HeyGen, versiunea 3 a API-ului:

| Operație | Cerere | Ce primește aplicația |
|---|---|---|
| Încărcarea portretului | POST către „assets”, formular cu câmpul fișier (JPEG sau PNG) | identificatorul resursei |
| Pornirea clipului | POST către „videos”, tip „image” (portretul vorbește): resursa, textul, identificatorul vocii, rezoluție 720p, raport 9:16, titlu opțional | identificatorul clipului |
| Citirea stării | GET către „videos” și identificatorul clipului | starea și, când e gata, adresa de redare și miniatura |

Cheia merge în antetul `x-api-key`; pornirea clipului poartă și un antet de idempotență egal cu identificatorul jobului, ca o cerere repetată să dea primul răspuns, nu un al doilea clip (și un al doilea cost).

**Timpi și mers.** Fiecare cerere are limită de 25 de secunde. Nu există sondaj pe server: starea se întreabă doar când o pagină o cere (playerul, la 4 secunde cât clipul e în lucru; telecomanda, pentru clipul ei). Un clip dat „gata” nu se mai întreabă. Starea citită este redusă la trei: „în lucru” (orice nu este nici „completed”, nici „failed”, inclusiv „pending”, „processing” sau „waiting”), „gata” și „eșuat”. Un clip declarat gata fără adresă de redare este tratat ca „în lucru”. Adresele de redare sunt semnate și expiră, durata lor nu este dată de documentația consultată: de aceea nu se păstrează niciodată, se cer din nou la fiecare afișare.

**Așteptarea textului.** Pentru clipurile cumpărătorilor, textul poate veni de la sesiunea de lucru a proprietarului prin „puntea” (vezi mai jos); dacă nu vine în 40 de secunde, se folosește textul aprobat. Un clip a cărui pornire nu s-a confirmat în 2 minute este socotit pierdut.

**Limite.**

| Aspect | Valoare |
|---|---|
| Portret | cel mult 3,5 MB, JPEG sau PNG |
| Mostră de voce (înregistrare în aplicație) | cel mult 10 secunde și 400 KB; se păstrează în aplicație, nu se trimite nicăieri |
| Plafon zilnic de generări | `HEYGEN_DAILY_CAP`; număr întreg de la 0 la 10 000; gol sau greșit înseamnă 30; ziua este ziua UTC; fiecare generare (probe sau clipuri ale cumpărătorilor) consumă credite HeyGen; când plafonul este atins, paginile spun „Limita zilnică de generări (<număr>) a fost atinsă. Mâine se poate din nou.” și nu se mai cere nimic |
| Rezoluție și format | 720p, 9:16, fix |

**Erori.** Cheie lipsă, voce lipsă, 401, 429, 5xx, rețea sau răspuns cu altă formă duc la un job „eșuat” cu codul serviciului (la pornire) sau la „în lucru” (la citirea stării, unde se mai întreabă). Textul erorii HeyGen este tăiat la 200 de caractere și nu conține niciodată cheia. Lipsa configurării dă „HeyGen nu este legat”. Un clip gata fără adresă acum dă „Clipul e gata, dar HeyGen nu a dat acum o adresă de redare.” cu butonul „Încearcă din nou”. Un refuz, o cheie lipsă, un plafon atins sau un artist neaprobat nu sunt erori ale cumpărării biletului: comanda rămâne.

**Modul fals (pentru teste).** Aplicația primește clientul HeyGen prin injectare. Testele dau un înlocuitor în proces care răspunde ca serviciul real, fără nicio cerere de rețea. Un test care nu trebuie să scoată nicio cerere din calculator trebuie să folosească acest înlocuitor sau un client injectat. Nu există o variabilă de mediu care să pornească un mod fals în aplicația rulată; în planul B (vezi secțiunea 7) lipsa cheii face același efect.

**Puntea către sesiune (nu este un serviciu extern, ci un canal către Mac-ul proprietarului).** Două scripturi de pe Mac citesc coada de clipuri care își așteaptă textul (la fiecare 3 secunde, cu timp de 10 secunde pe cerere) și trimit textul scris de asistent. Ele vorbesc cu două rute ale aplicației: citirea cozii și trimiterea textului pentru un clip. Singura credențială este `SCENA_BRIDGE_KEY` (cel puțin 16 caractere); fără ea, sau mai scurtă, cele două rute răspund 404 și textul aprobat se folosește orice ar spune comutatorul. O cheie greșită dă 401. Răspunsurile la trimitere: 200 (textul a fost luat și serviciul video a fost întrebat), 422 (textul încalcă o limită, clipul mai așteaptă), 409 (clipul nu mai așteaptă sau termenul a trecut), 404 (clip inexistent), 423 sau 503 (un comutator sau lipsa conexiunii interzic generarea), 502 (serviciul video a refuzat). Cheia HeyGen nu pleacă niciodată din aplicație: sesiunea trimite doar text. Adresa aplicației pentru scripturi vine din `SCENA_BRIDGE_URL`.

**Ce se trimite și ce nu.** Către HeyGen: portretul artistului, textul clipului (poate conține prenumele cumpărătorului, ca în „Salut, Ioana!”), identificatorul vocii, titlul. Nu se trimite: mostra de voce a artistului din aplicație, alte date ale cumpărătorului, cheia nu ajunge în browser, în răspunsuri sau în jurnal.

**Variabile de mediu.** `HEYGEN_API_KEY`, `HEYGEN_VOICE_ID` (ambele necesare pentru a genera; portretul se poate trimite doar cu cheia), `HEYGEN_DAILY_CAP`, `SCENA_BRIDGE_KEY`, `SCENA_BRIDGE_URL` (doar pentru scripturile de pe Mac).

### 2.4 RunPod (placa video pentru Creație)

**Ce face.** Modulul [30 Creație](module/30-creatie.md) închiriază, la cerere, un singur pod cu placă video pe RunPod, pe care rulează imaginea de container a studioului open-source (licență MIT; nu se modifică) cu volumul de modele montat. Browserul nu vorbește niciodată cu podul: o rută a aplicației (`/api/studio/creatie/...`) vorbește cu el.

**Ciclul de viață al podului.**

1. Pornire (buton, doar pentru cine are voie): aplicația verifică că nu există deja un pod cu numele fix „cue-drop-creatie” care să nu fie terminat („E deja conectată o placă video. Deconecteaz-o întâi.”), verifică că placa aleasă este liberă acum („Placa aceasta nu e liberă acum pe RunPod. Alege alta.”) și cere crearea podului: cloud „secure”, imaginea studioului, disc de 40 GB, portul 3000 prin proxy, o singură placă, CUDA minim 13.0, volumul de modele montat (global, sau de rețea dacă este setat un centru de date), variabilele podului (parola podului, pachetele de modele „toate”, opțional un jeton Hugging Face pentru modelele a căror licență cere cont). Dacă lipsește cheia RunPod sau parola podului: „Cheia RunPod sau parola podului nu e setată pe server.”
2. Alegerea plăcii: se listează catalogul de plăci; rămân plăcile NVIDIA întregi (fără felii MIG), cu cel puțin 24 GB memorie, cu preț „secure” mai mare ca zero și disponibilitate mare, medie sau mică acum, sortate după preț, apoi după memorie.
3. Stare: podul este „pornește” până când rulează și studioul din el răspunde (o cerere de verificare cu limită de 4 secunde către adresa lui prin proxy, cu cookie-ul parolei); imaginea are nevoie de câteva minute să se descarce și să pornească. „Gata” = rulează și răspunde. Dacă este ieșit sau în eroare, apare ca „se oprește”.
4. Folosire: cererile omului sunt trimise podului cu cookie-uri derivate din parolă (unul pentru acces, unul pentru identitatea fiecărei persoane, ca fiecare să-și vadă doar rulările); răspunsurile JSON sunt rescrise ca să arate către ruta aplicației; fișierele (imagine, video, sunet) se arată în pagină doar dacă sunt de tipuri media cunoscute, restul se descarcă. Fișierele de la pod nu se tratează niciodată ca pagini ale aplicației.
5. Salvare: rulările terminate se copiază în galeria persoanei (Supabase Storage, găleata „creatie”, fișiere până la 50 MB), cu reîncercare de cel mult 3 ori; o rulare pe o placă care nu mai există este marcată ca nesalvată.
6. Oprire automată: cronul de la fiecare minut cheamă ruta de citire și oprește (șterge) podul când nu rulează nimic, totul este salvat și podul a stat fără activitate 10 minute de la ultima pornire sau ultima rulare. Butonul „Oprește” salvează întâi și oprește fără să aștepte cele 10 minute; o rulare în curs îl oprește dacă nu se cere forțat.
7. Ștergere: cerere de ștergere a podului după identificator.

**Cron.** Ruta `GET /api/cron/creatie` este singura din fișierul de planificare al gazdei (la fiecare minut). Este protejată cu `CRON_SECRET`: fără el, 503 („Verificarea programată nu este configurată.”); cu un secret greșit, 401 („Neautorizat.”); fără cheie RunPod, 200 cu mențiunea că a fost sărit. Vercel Cron trimite singur `Authorization: Bearer <CRON_SECRET>`. Durata maximă a funcției este 300 de secunde. Răspunsul conține doar numere (stare pod, ora opririi, motivul pentru care nu se oprește, câte s-au salvat, câte au eșuat, dacă s-a oprit).

**Timpi.** Cereri către RunPod: fără limită proprie, doar cea a funcției (300 s pentru cron și pentru ruta Creației); verificare „răspunde?” 4 secunde; citirea unei rulări în trecere 8 secunde; copierea unui fișier 60 de secunde; stare reținută în memorie 5 secunde; curățenie oportunistă la cel mult 20 de secunde. Prima încărcare a unui model într-o sesiune este lentă (de ordinul a 4 până la 10 MB pe secundă); următoarele pe același pod îl refolosesc.

**Cost.** Aplicația citește prețul pe oră din catalogul RunPod (nu îl inventează) și arată costul până acum și o estimare pe unealtă (minute estimate din rulări anterioare, înmulțite cu prețul pe oră al plăcii). Nu există în cod un plafon de cost în bani; singura plasă este oprirea automată după 10 minute fără activitate și cronul la minut. Un plafon de cost nu este definit: de verificat dacă este nevoie de unul.

**Erori.** Orice eșec al RunPod devine 502 cu mesajul scurt („RunPod” plus codul și cel mult 200 de caractere din răspuns); pod offline 503; rulare pierdută 404; fără cheia RunPod podul este „inexistent” și nu se face nicio cerere.

**Ce nu se trimite.** Cheia RunPod și parola podului rămân pe server. Unealta de schimbare a fețelor sau corpurilor (face-swap, character-swap, outfit-swap, recast) nu se oferă fanilor.

**Variabile de mediu.** `RUNPOD_API_KEY`, `CREATIE_POD_KEY` (parola podului), `CREATIE_VOLUME_ID` (volumul modelelor; are valoare implicită în aplicație), `CREATIE_DATA_CENTER` (doar dacă se folosește un volum de rețea în loc de cel global), `HF_TOKEN` (opțional), `CRON_SECRET`.

### 2.5 Supabase

**Ce face.** Trei lucruri: păstrează datele aplicației, păstrează evenimentele brute ale sursei Live și păstrează fișierele. Se atinge doar prin cereri HTTP (interfața REST a PostgREST și interfața de stocare); nu există bibliotecă client Supabase. Cheia „service role” rămâne pe server.

**1. Rândul magaziei și jurnalul** (modulul [02 Magazia de date](module/02-magazie-date.md)).

- Se activează cu `SCENA_STORE` egal cu `supabase` (fără majuscule și spații). Cu `SCENA_STORE=supabase` și fără adresă sau cheie, este o eroare, nu o revenire tăcută la fișier. Adresa trebuie să înceapă cu `https://` (`http://` doar pe localhost sau 127.0.0.1).
- Tabelul `scena_store`: un rând pe instalare (numele rândului din `SCENA_STORE_ROW`, implicit „main”), cu un număr de versiune și datele ca un singur obiect JSON. Se citește rândul întreg; scrierea este condiționată de versiune (versiune plus unu, doar dacă rândul mai are versiunea citită); la ciocnire se reîncarcă și se reia o singură dată, apoi se raportează clar.
- Tabelul `scena_journal`: arhiva jurnalului. Cele mai noi `SCENA_JOURNAL_KEEP` intrări (implicit 5000, minimum 1000) rămân în rând; cele vechi se mută în loturi de 500 când jurnalul depășește cu 500 limita (deci la 5500 cu valoarea implicită). Citirea la copie merge pe pagini de 1000. Dacă tabelul lipsește sau nu răspunde, aplicația merge mai departe cu tot jurnalul în rând și reîncearcă după 60 de secunde (pagina de stare arată galben).
- Timpi: 10 secunde pe cerere pentru `scena_store`, 3 secunde pentru `scena_journal`.
- Antet suplimentar `x-scena-key` din `SCENA_STORE_ACCESS_KEY`, dacă este setat (când cheia de acces este publică și politicile tabelului verifică antetul).
- Scripturile SQL de creat tabelele sunt în folderul de infrastructură al aplicației (trei fișiere: magazia, jurnalul, evenimentele); în reconstrucție trebuie rescrise din modelul de date.

**2. Evenimentele sursei Live** ([22 Integrare și ingestie](module/22-integrare-ingestie.md)). Opțional, doar pentru durabilitate: tabelul `scena_events` (evenimente brute cu cheie primară pe identificator; tipurile admise sunt scanare la poartă, plată, mișcare de stoc, ping de locație, pontaj de personal, poartă de personal), plus tabelele agregate pe minut, pe zi și al respingerilor, alimentate de un declanșator. Timp 10 secunde pe cerere, fără cache, pagini de 1000 de rânduri și cel mult 12 pagini pe citire; magazia de evenimente de pe baza de date se citește cel mult o dată pe secundă pentru toate ecranele. Fără Supabase evenimentele stau în memorie (suficient pentru un singur proces, nimic durabil). Dacă baza nu răspunde, feed-ul se marchează „căzut”.

**3. Fișiere (Storage).** Găleți private; browserul urcă direct în stocare cu adrese semnate (de aceea limita de 4,5 MB a funcției Vercel nu lovește fișierele mari).

| Găleata | Pentru ce | Limită pe fișier | Tipuri | Cine o folosește |
|---|---|---|---|---|
| `studio` | clipurile trimise de fani | 41 943 040 octeți (40 MB); clipul de cel mult 60 de secunde | video mp4 și webm | 28 |
| `creatie` | galeria rezultatelor din Creație | 50 MB (limita Supabase pe fișier pe planul de bază, cum spune comentariul din cod) | imagini, video, sunet | 30 |

Cereri, în cuvinte: crearea găleții la prima nevoie (200, 400 sau 409 înseamnă că există), adresă de urcare semnată (POST către „upload/sign” cu corp gol, apoi PUT direct cu tipul), adresă de citire semnată cu durată în secunde (600 de secunde pentru galeria Creației), informații despre fișier (mărime și tip), ștergere pe prefix. Fără Supabase, cu `SCENA_PERSIST` egal cu `0`, sau cu orice lipsă a adresei sau cheii, fișierele stau în memoria procesului și sunt servite de ruta `/api/studio/blob/<cheie>`; adresele semnate din memorie se semnează HMAC cu `SCENA_SESSION_SECRET` (fără el, secret aleatoriu al procesului: adresele nu supraviețuiesc unei reporniri). Fișierele studioului campaniilor încheiate de mai mult de 30 de zile se șterg de ruta de cron a clipurilor.

**Ce se trimite.** Toate datele aplicației (demo) stau în rând, inclusiv jurnalul. Cheia „service role” și cheia de acces nu ies din server. Nu se trimite nimic în afara datelor aplicației.

**Rate limit și limite de plan.** Codul nu stabilește limite ale Supabase în afară de cele de mai sus. Limitele planului (rânduri, trafic, spațiu) sunt de verificat.

**Variabile de mediu.** `SCENA_STORE`, `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `SCENA_STORE_ACCESS_KEY`, `SCENA_STORE_ROW`, `SCENA_JOURNAL_KEEP`, `SCENA_PERSIST`, `SCENA_DATA_DIR`.

### 2.6 Vercel

**Ce face.** Găzduiește aplicația. Fără fire de execuție care rulează în fundal, fără ceasuri și fără websockets: ecranele sondează.

| Aspect | Valoare |
|---|---|
| Regiune | Frankfurt (`fra1`), aceeași cu a magaziei, ca o apăsare să nu traverseze oceanul |
| Cron | un singur job în fișierul de planificare: `GET /api/cron/creatie`, la fiecare minut |
| Cron neplanificat | `GET /api/cron/clipuri` (citirea campaniilor și ștergerea fișierelor expirate) nu este în fișierul de planificare; are nevoie de un planificator extern care o cheamă cu `Authorization: Bearer <CRON_SECRET>`. Fără `CRON_SECRET` răspunde 503 „Citirea programată nu este configurată.”, cu secret greșit 401 „Neautorizat.” |
| Corp de cerere | cel mult 4,5 MB pe cerere către o funcție; de aceea înregistrarea pentru STT este limitată la 4 MB, portretul la 3,5 MB, iar clipurile fanilor se urcă direct în stocare |
| Durate maxime ale funcțiilor | brief 30 s; QM întrebare 30 s; QM voce 30 s; QM ascultare 30 s; QM camere 10 s; raport 30 s; Jackpot generare 30 s; Jackpot rânduri 20 s; portret artist 60 s; stare clip 30 s; punte (ambele rute) 30 s; ruta Creației 300 s; cron Creație 300 s. Celelalte rute folosesc valoarea implicită a platformei (de verificat) |
| Variabile de mediu | se pun în panoul Vercel (Settings, Environment Variables); local în fișierul de mediu local (ignorat de git). `NODE_ENV` îl pune platforma, nu se setează de mână |
| Anteturi de siguranță pe toate rutele | nu se indexează (`X-Robots-Tag` noindex, nofollow), `X-Content-Type-Options` nosniff, `Referrer-Policy` strict-origin-when-cross-origin, încadrarea în cadre doar de aplicația însăși |
| Mai multe instanțe | fiecare instanță are propria copie în memorie, propriile limitatoare și propriile comutatoare citite; o instanță care n-a văzut un comutator îl află din rând la cererea ei următoare |
| Emițătorul din Regie | emite doar cât o pagină `/regie` este deschisă; nu se adaugă cron pentru el |

Dacă planul Vercel permite un cron la fiecare minut și dacă durata de 300 de secunde este permisă pe plan este de verificat.

**Variabile de mediu.** Toate cele din secțiunea 3; platforma pune `NODE_ENV`.

### 2.7 YouTube Data API

**Ce face.** Singura integrare reală cu o rețea socială (modulul [32 Campanii și clipuri](module/32-campanii-clipuri.md)). Citește cifrele clipurilor YouTube pe care participantul le-a înregistrat prin link. TikTok și Instagram nu au furnizor real: toate cifrele lor sunt inventate de un furnizor simulat.

**Cerere.** O singură operație: lista de videoclipuri (versiunea 3 a API-ului), cu părțile „snippet” și „statistics”, pentru identificatorii de videoclip înregistrați, în grupuri de cel mult 50, cu cheia în parametrul `key`. Nu se caută și nu se listează canalul; un videoclip privat sau șters lipsește pur și simplu din răspuns. Fără clipuri înregistrate pe un cont nu se face nicio cerere. Câmpurile folosite: identificator, titlu, descriere, canal, data publicării, vizualizări, aprecieri, comentarii (numere scrise ca text; lipsă înseamnă 0). Descrierea păstrată este titlul, un rând nou, descrierea.

**Timp, erori, limite.** Cererea nu are limită de timp proprie în cod; orice răspuns care nu este 2xx aruncă eroarea „YouTube API a răspuns cu HTTP <cod>”, iar citirea campaniei respective este marcată eșuată în rezultatul cronului (celelalte campanii merg mai departe). Cota API-ului nu este definită în cod: de verificat pe documentația Google.

**Activare.** Doar când `YOUTUBE_API_KEY` este setată (nevidă după tăiere); altfel toate citirile sunt simulate. Se rulează prin cron (`/api/cron/clipuri`) și prin butoanele de citire de pe pagini.

**Ce se trimite.** Identificatorii clipurilor publice și cheia API (în adresa cererii, pe server). Nu se trimite nimic despre participant.

**Variabile de mediu.** `YOUTUBE_API_KEY`, `CRON_SECRET`.

### 2.8 API-urile browserului

Nu sunt servicii externe, dar la demo sunt tratate ca integrări, fiindcă fiecare are rezervă. Niciun API nu cere permisiune în afară de cele marcate.

| API | Unde | Detalii | Rezervă |
|---|---|---|---|
| Recunoaștere de vorbire (`SpeechRecognition`, sau varianta cu prefix din Chrome și Safari) | QM (10), prompterul din telecomandă (34) | QM: limbă `ro-RO` sau `en-GB`, rezultate intermediare, ascultare continuă, o singură alternativă; prompter: `ro-RO` sau `en-US`. Erorile „no-speech” și „aborted” sunt ignorate; „not-allowed”: „Browserul nu are voie să folosească microfonul.”; altele: „Nu am putut asculta.” | Fără API: QM trece pe înregistrare plus ruta de transcriere; fără transcriere, omul scrie. Prompter: „Browserul acestui telefon nu poate asculta. Scrie fraza mai jos.” și ritmul „După voce” nu apare |
| Sinteză de vorbire (`speechSynthesis`) | QM (10) | limba `ro-RO` sau `en-GB`, vocea aleasă după regula din modulul 10; este vocea de rezervă pentru ElevenLabs | Dacă browserul nu o are, QM răspunde doar în text |
| `getUserMedia` plus `MediaRecorder` (microfon) | QM (rezerva pentru recunoaștere, înregistrare la 24 000 biți/s, nivel măsurat cu un analizor), artist („mostra de voce”, 35), studioul fanilor (28) | Formatele se aleg în ordinea: webm cu opus, webm, mp4, ogg cu opus, ogg; dacă niciunul nu e admis pe nume, alege browserul | „Browserul acesta nu poate înregistra sunet.” |
| Cameră (`getUserMedia` video, `facingMode` „user”, fără sunet) | scanare în studioul artiștilor (29) | cadre pe canvas, cel mult 640 px lățime, JPEG 0,8, amprentă SHA-256 | refuz sau lipsă: mesajul din modulul 29; imaginile de test rămân calea de rezervă |
| Selfie prin intrarea de fișier cu atributul de captură „user” | telecomandă (34) | poza se micșorează la cel mult 1280 px pe latura lungă, JPEG 0,86 | pe laptop se deschide selectorul de fișiere |
| `captureStream`, Web Audio, WebCodecs | montajul clipurilor fanilor (28, 31) | codificatoare din browser | studioul spune că browserul nu poate face clipul |
| Geolocalizare (`navigator.geolocation`) | niciun modul | nu se folosește și nu se cere nicio permisiune; poziția este simulată pe server (modulul 25) | nu se aplică |
| Clipboard (`navigator.clipboard`) | „Copiază linkul” (05, 12, 26, 33, 22) | scrie adresa întreagă | dacă browserul refuză, apare un câmp doar de citire cu adresa, selectat la focalizare |
| WebGL 2, apoi 1 | harta 3D (07) | contextul de probă se eliberează imediat | fără WebGL: harta plată; 3D nu se oferă |
| `localStorage`, `sessionStorage` | limba și ciorne (30), coada telefonului (14), marcajele ecranului de scenă (34, 36), starea turului (03) | cheile sunt la alegerea constructorului | blocat: totul rămâne în memoria paginii |
| `visibilitychange`, `ResizeObserver`, `matchMedia`, `prefers-reduced-motion`, ecran complet, istoric | sondaje care se opresc cât fila este ascunsă, hărți, ture | | sondajul se oprește cu fila ascunsă și pornește imediat la revenire |
| Cookie-uri | `scena_acces`, `scena_rol`, `scena_lang`, `scena_start`, `scena_eveniment`, `scena_sid`, `scena_attr` și cele ale cozii de lansare | semnate cu HMAC-SHA256 | fără cookie-uri nu se poate intra |
| Web Crypto (HMAC, SHA-256, generator aleatoriu) | poarta, rute, teste | același cod în poartă, rute și teste | nu există rezervă |
| `Intl` | formate de număr, monedă, dată, oră în `ro-RO` și `en`, fusul `Europe/Bucharest` | | |
| Tipărire (`window.print`) | brief, raport | | |

Browserul recomandat pentru demo este Chrome sau Safari (singurele care au recunoașterea de vorbire cu sau fără prefix); alte browsere merg fără ea. Dacă recunoașterea de vorbire a browserului trimite sunetul unui serviciu din rețea nu este definit în cod: de verificat pentru planul B fără internet (secțiunea 7).

---

## 3. Tabelul complet al variabilelor de mediu

Numai nume. Nicio valoare și niciun exemplu de valoare. „Prod” înseamnă producția pe Vercel; „dev” înseamnă dezvoltarea locală. Variabilele cu valori secrete nu se pun niciodată în repo; local stau în fișierul de mediu local (ignorat de git), pe Vercel în panoul de variabile.

| Nume | Folosit de | Obligatoriu | Ce se întâmplă dacă lipsește |
|---|---|---|---|
| `SCENA_PASSWORD` | poarta (01), toate rutele | prod: da; dev: nu | prod: site-ul răspunde 503 „Site-ul nu este configurat.”; dev: poarta este oprită (modul fără parolă), iar semnarea folosește o cheie fixă de dezvoltare |
| `SCENA_SESSION_SECRET` | semnarea cookie-urilor, jetoanelor de invitație, jetoanelor „Confirmi?”, adreselor din memorie (01, 05, 12, 21, 28) | prod: da (cel puțin 16 caractere, aleatoare); dev: nu | prod: 503; dev: cheie fixă de dezvoltare; adresele din memorie ale studioului nu supraviețuiesc unei reporniri |
| `SCENA_STORE` | alegerea magaziei (02) | prod pe Vercel: da (valoarea `supabase`); dev: nu | fișier local sau memorie (fișierul local nu merge pe Vercel) |
| `SUPABASE_URL` | magazie, evenimente, Storage (02, 22, 28, 30) | da, când `SCENA_STORE` este `supabase` | eroare clară (nu revenire tăcută la fișier); fără ea Storage trece pe memorie |
| `SUPABASE_SERVICE_ROLE_KEY` | la fel | da, când `SCENA_STORE` este `supabase` | la fel |
| `SCENA_STORE_ACCESS_KEY` | magazie, evenimente (02, 22) | nu | nu se trimite antetul `x-scena-key` |
| `SCENA_STORE_ROW` | magazie (02) | nu | rândul „main” |
| `SCENA_JOURNAL_KEEP` | arhiva jurnalului (02, 11) | nu | 5000; valorile mai mici ca 1000 sau greșite duc la 5000 |
| `SCENA_PERSIST` | magazie, Storage (02, 28, 30) | nu | pornit; valoarea `0` ține datele și fișierele doar în memorie (probe locale, teste) |
| `SCENA_DATA_DIR` | fișierul local de date și copiile „Adu înapoi” (02, 04, planul B) | nu | folderul de date implicit al aplicației |
| `CRON_SECRET` | rutele de cron: Creație (30), clipuri (28, 32) | prod: da, dacă pornești cronul | rutele răspund 503 și nu fac nimic; cu valoare greșită 401 |
| `SCENA_QUEUE_SECRET` | jetoanele de admitere ale cozii de lansare (23) | nu | derivat din `SCENA_SESSION_SECRET`; în producție fără niciunul, eroare; în afara producției, secret public de dezvoltare |
| `ANTHROPIC_API_KEY` | toate funcțiile de model (08, 09, 10, 17, 18, 20, 23, 30, 31) | nu | merg șabloanele și motorul local; pagina de stare arată „cheie lipsă” |
| `ELEVENLABS_API_KEY` | vocea și transcrierea lui QM (10) | nu | vorbește vocea browserului; ruta de ascultare răspunde 503 |
| `ELEVENLABS_VOICE_ID` | vocea română (10) | nu | vocea implicită „Andrei” |
| `ELEVENLABS_VOICE_ID_EN` | vocea engleză (10) | nu | vocea implicită „Daniel” |
| `ELEVENLABS_MODEL_EN` | modelul englez (10) | nu | `eleven_multilingual_v2` |
| `HEYGEN_API_KEY` | Mesajul artistului (35, 24, 34, 36) | nu | „HeyGen nu este legat”; nu se trimite și nu se generează nimic |
| `HEYGEN_VOICE_ID` | generarea clipurilor (35) | da, împreună cu cheia, ca să se genereze | portretul se poate trimite, niciun clip nu se generează, pagina spune ce lipsește |
| `HEYGEN_DAILY_CAP` | plafonul zilnic de generări (35) | nu | 30; valoare greșită sau goală duce la 30 |
| `SCENA_BRIDGE_KEY` | puntea către sesiune (35) | nu | cel puțin 16 caractere; goală sau mai scurtă înseamnă punte oprită: cele două rute răspund 404 și se folosește textul aprobat |
| `SCENA_BRIDGE_URL` | scripturile de pe Mac ale punții (35) | nu | adresa implicită a demonstrației publicate |
| `YOUTUBE_API_KEY` | citirea clipurilor (32) | nu | toate citirile sunt simulate |
| `SCENA_INGEST_KEYS` | ruta de evenimente (22), emițătorul din Regie (37), pontaj (14), porți (14) | prod: da; dev: nu | prod: ruta de evenimente răspunde 503 și nu primește nimic; dev: fiecare producător are o cheie de dezvoltare |
| `SCENA_EMITTER_KEY` | emițătorul din Regie (22, 37) | prod: da, dacă folosești emițătorul | dev: cheie de dezvoltare; prod: emițătorul nu poate trimite |
| `SCENA_TEREN_KEY` | pontajul „Sunt la post” de pe `/eu` (14) | prod: da, dacă vrei pontaj de pe telefon | butonul răspunde cu o eroare clară; dev: cheie de dezvoltare |
| `SCENA_ISSUER_KEYS` | trecerea clientului de la platformă în Cue Drop (24, 01) | prod: da, pentru „Intră în Cue Drop din contul platformei (simulat)” | ruta răspunde 503; butonul spune că trecerea nu este pornită; dev: nu are valoare implicită |
| `SCENA_DISPATCH_TIMEOUT_SECONDS` | cererile de trimitere către oameni (08, 14, 21) | nu | 60 de secunde (între 5 și 300) |
| `SCENA_LIVE_STALE_SECONDS` | pragul „fără date” al sursei Live (08, 22) | nu | 120 de secunde (între 5 și 3600) |
| `RUNPOD_API_KEY` | placa video Creație (30) | nu | podul este „inexistent”, nu se face nicio cerere; butonul de pornire spune „Cheia RunPod nu e setată pe server.” |
| `CREATIE_POD_KEY` | parola podului (30) | da, dacă pornești podul | „Cheia RunPod sau parola podului nu e setată pe server.” |
| `CREATIE_VOLUME_ID` | volumul modelelor (30) | nu | valoarea implicită din aplicație; obligatoriu doar cu `CREATIE_DATA_CENTER` |
| `CREATIE_DATA_CENTER` | volum de rețea în loc de cel global (30) | nu | volumul global, podul pornește în orice centru |
| `HF_TOKEN` | jeton Hugging Face pentru modelele cu licență pe cont (30) | nu | nu se trimite podului; unele modele pot lipsi (de verificat care) |
| `NODE_ENV` | poarta, cookie-urile, fișierul local, testele | nu se setează de mână | îl pune platforma; `test` oprește fișierul local |
| `SCENA_INGEST_KEY` | unealta de linie de comandă care inventează trafic (22, bonus) | nu | unealta refuză să pornească; cheia se citește doar din mediu, niciodată dintr-un argument și niciodată afișată |
| `SCENA_BASE_URL` | aceeași unealtă (adresa serverului) | nu | unealta cere opțiunea de adresă |
| `SCENA_OFFLINE_LOG` | protecția de rețea a planului B (secțiunea 7) | nu | refuzurile nu se scriu într-un fișier |

Variabile folosite doar de teste, nu de aplicație: `E2E_BASE_URL`, `E2E_PASSWORD`, `E2E_SESSION_SECRET`, `E2E_INGEST_KEY`, `E2E_BRIDGE_KEY`, `E2E_PUNTE`, `E2E_SHOTS`, `E2E_SOFTWARE_GL`. Nu se numără în tabel și nu trebuie incluse în aplicație.

Reguli pentru toate: o variabilă goală sau doar cu spații se tratează ca lipsă; numerele greșite (text, negativ, în afara intervalului) cad pe valoarea implicită, fără eroare; nicio variabilă nu trebuie să ajungă în browser (nu se folosește prefixul public al platformei pentru niciuna).

---

## 4. Comutatoarele de urgență

Cinci comutatoare, stocate în magazie (nu în variabile de mediu), ca fiecare instanță să le vadă la cererea ei următoare. Doar sesiunea proprietarului le poate schimba (mesajul altfel: „Doar proprietarul poate schimba comutatoarele.”); se schimbă pe pagina de stare din Regie. Textele din interfață, verbatim:

| Comutator | Titlu RO | Ce face RO | Titlu EN | Ce integrare oprește |
|---|---|---|---|---|
| `ai_off` | „Fără model (Claude)” | „Nimic nu mai cheamă modelul. QM, asistentul de bilet, rezumatul „Ce arde azi”, ofertele și citirea documentelor răspund cu varianta lor fără model și spun asta pe ecran.” | „No model (Claude)” | Anthropic, în toate funcțiile din 2.1. În plus, nu se mai generează clipuri HeyGen (cod `AI_OFF`: „Comutatorul „model oprit” e pus: nu se generează nimic până când proprietarul îl scoate.”), așa că oprește indirect și HeyGen și puntea |
| `voice_off` | „Fără vocea ElevenLabs” | „QM vorbește cu vocea browserului, cu mesajul pe care îl arată deja când vocea serviciului nu răspunde. Nu se mai trimite nimic la ElevenLabs.” | „No ElevenLabs voice” | ElevenLabs: și text în vorbire, și transcriere |
| `read_only` | „Doar citire” | „Nimeni în afară de proprietar nu mai poate schimba nimic: orice modificare a unui organizator, a unui post sau a unui client e refuzată. Pe toate paginile apare un banner.” | „Read only” | Nu oprește un serviciu extern, ci scrierile unei sesiuni de rol în Supabase (munca se aruncă și se întoarce o eroare de doar-citire); oprește și generările HeyGen cerute de un rol (cod `READ_ONLY`: „Cue Drop este în modul doar-citire: nu se generează nimic până când proprietarul îl scoate.”). Proprietarul scrie ca de obicei. Bannerul: „Modul doar-citire e pornit: nimeni în afară de proprietar nu poate schimba date acum.” |
| `emitter_off` | „Fără emițătorul de evenimente” | „Emițătorul demo se oprește și nu mai poate fi pornit. Nu mai intră evenimente simulate în Live până nu dezactivezi comutatorul.” | „No event emitter” | Emițătorul demo (ingestie în același proces; nicio rețea externă). Mesajul pe pagină: „Emițătorul e oprit de proprietar (comutatorul „Fără emițătorul de evenimente”).” |
| `clock_paused` | „Ceasul simulării oprit” | „Ora simulată rămâne pe loc, la momentul în care activezi comutatorul. Harta, programul și simularea nu mai înaintează. Când îl dezactivezi merg mai departe din același loc.” | „Simulation clock paused” | Niciun serviciu extern; oprește ceasul demo al hărții, programului și simulării |

Pe lângă comutatoare există setarea „qm_lang” (engleză sau română, implicit engleză; cine a ales și când se vede pe pagina de stare), care alege limba în care vorbește QM și vocea ElevenLabs folosită.

**Indicatorul „Sistem” din antet** (verde, galben sau roșu), fără nicio cerere către serviciile externe: roșu când magazia nu răspunde sau când `read_only` este pornit; galben când orice alt comutator este pornit, când un serviciu cu cheie setată a eșuat în ultimele 15 minute fără nicio reușită după, când emițătorul are o eroare sau când arhiva jurnalului este căzută; altfel verde. Etichetele: „Sistemul funcționează normal”, „Atenție: un comutator e activ sau un serviciu are probleme”, „Problemă: magazia de date nu răspunde sau modul doar-citire e pornit”. Pagina de stare („Starea scenei”) arată doar dacă o cheie este setată (niciodată valoarea), clase de erori (niciodată textul lor), numere și ore, și „proprietar” ca singurul nume; numărătoarea apelurilor către model pe ultima oră (total, eșuate, cu rezervă); starea emițătorului; copiile de siguranță.

Bannerul de doar-citire se actualizează prin ruta de modul de la 10 secunde.

---

## 5. Costuri și limite

Doar ce stabilesc codul sau documentele proiectului. Prețurile în bani ale serviciilor nu sunt în cod și nu se inventează aici.

| Serviciu | Ce stabilește codul | De verificat |
|---|---|---|
| Anthropic | Limite de jetoane și de cereri din tabelul din 2.1; o numărătoare a apelurilor pe ultima oră pe pagina de stare (total, eșuate, cu rezervă); nicio plasă de buget în bani | Prețul pe jeton al modelelor folosite; limitele contului |
| ElevenLabs | Cel mult 400 de caractere pe apel TTS; cel mult 60 de secunde și 4 MB pe transcriere; 30 de ture pe 10 minute pe sesiune | Prețul pe caracter și pe minut; caracterele incluse în plan; dacă vocea „Andrei” este disponibilă pe planul contului |
| HeyGen | Fiecare generare consumă credite; plafon zilnic `HEYGEN_DAILY_CAP` (implicit 30, ziua UTC); 720p, 9:16; fără sondaj pe server (se reduce numărul de cereri de stare) | Prețul în credite pe clip; creditele contului; durata de viață a adreselor de redare |
| RunPod | Prețul pe oră se citește din catalog; costul până acum și estimarea pe unealtă se arată în pagină; oprire automată după 10 minute fără activitate; cron la minut; cel mult un pod; plăci cu cel puțin 24 GB | Un plafon de cost în bani nu există; costul volumului de modele; timpul de încărcare al unui model nou (măsurat 4 până la 10 MB pe secundă) |
| Supabase | Fișier de cel mult 40 MB (studio) și 50 MB (Creație); jurnalul în rând limitat la 5000 de intrări; pagini de 1000 de rânduri; cel mult 12 pagini pe citire de evenimente | Limitele planului (spațiu, trafic, rânduri, număr de conexiuni) |
| Vercel | Regiune fra1; corp de cerere 4,5 MB; durate maxime pe rută din 2.6; cron la minut | Dacă planul permite cron la minut și durate de 300 de secunde; limita de invocări |
| YouTube Data API | 50 de identificatori pe cerere; fără clipuri înregistrate nu se face cerere | Cota zilnică și costul în unități al operației folosite |
| Ingestie (sistemele care trimit evenimente) | 500 de evenimente pe lot; corp de cel mult 256 KB; 120 de loturi și 60 000 de evenimente pe minut pe producător, pe instanță; după depășire răspuns 429 cu secundele de așteptat; ore acceptate: cel mult 10 minute în viitor și 24 de ore în trecut | |

---

## 6. Diagrama

```mermaid
flowchart LR
  subgraph Browser["Browser (telefon, laptop, ecran de scenă)"]
    UI["Pagini Cue Drop"]
    SR["Recunoaștere de vorbire"]
    SS["Sinteză de vorbire"]
    MR["Microfon, cameră, înregistrare"]
    LS["Stocare locală, cookie-uri"]
  end

  subgraph Vercel["Vercel, regiunea Frankfurt"]
    APP["Aplicația: pagini, rute /api, GraphQL"]
    CR1["Cron la minut: /api/cron/creatie"]
    CR2["Cron extern: /api/cron/clipuri"]
  end

  subgraph Supa["Supabase"]
    ST["Tabel scena_store (un rând)"]
    JR["Tabel scena_journal (arhivă)"]
    EV["Tabele de evenimente Live"]
    BK["Stocare: găleți studio și creatie"]
  end

  CL["Anthropic Claude"]
  EL["ElevenLabs: voce și transcriere"]
  HG["HeyGen: clipuri video"]
  RP["RunPod: placă video"]
  YT["YouTube Data API"]
  MAC["Mac-ul proprietarului: scripturi de punte"]
  SYS["Sisteme care trimit evenimente: porți, cashless, aplicație"]

  UI --> APP
  SR --> UI
  UI --> SS
  UI --> MR
  UI --> LS
  APP --> ST
  APP --> JR
  APP --> EV
  APP --> BK
  UI -- "urcare directă cu adresă semnată" --> BK
  APP -- "QM, rezumate, citire documente" --> CL
  APP -- "TTS și STT" --> EL
  APP -- "portret, clip, stare" --> HG
  APP -- "pornire, stare, oprire pod" --> RP
  CR1 --> APP
  CR2 --> APP
  APP -- "videos.list" --> YT
  MAC -- "cheia punții: coadă și text" --> APP
  SYS -- "POST /api/ingest/events" --> APP
```

Săgețile spre Claude, ElevenLabs, HeyGen, RunPod și YouTube sunt toate pornite de server, niciodată de browser (cheile nu ajung în browser). Singura săgeată de la browser direct la un serviciu extern este urcarea clipurilor fanilor în stocare cu adrese semnate de scurtă durată.

---

## 7. Plan B fără rețea

Comanda locală `npm run scena:plan-b` pornește aplicația construită, pe laptop, pe adresa `http://localhost:4410` (portul se poate schimba), fără nicio cheie și fără internet. Este opțională pentru reconstrucție, dar descrie ce trebuie să fie adevărat când nu există rețea.

**Cum se pornește.** Verifică portul; construiește aplicația dacă nu există o construcție sau sursele sunt mai noi; face o copie proaspătă a unui instantaneu cu nume (implicit „seed”, adică ce dă „Pornește de la zero”) în folderul de rulare (ignorat de git; rularea precedentă se păstrează ca „previous”); pornește serverul cu `SCENA_DATA_DIR` îndreptat spre acea copie; așteaptă să răspundă pagina de parolă; scrie adresa. Instantaneele se pot lista, salva cu nume și porni cu o opțiune. Parola se citește dintr-un fișier de secrete local sau din mediu și nu se afișează. Fișierul de date al dezvoltatorului nu se atinge niciodată și se verifică înainte și după că este neschimbat.

**Ce este golit.** Serverul rulează cu toate variabilele care cer rețea goale: Claude, ElevenLabs, Supabase, cheia de acces a magaziei, secretul de cron. O protecție suplimentară refuză orice conexiune către altă mașină și o scrie într-un fișier de refuzuri (`SCENA_OFFLINE_LOG`); numărul se afișează la oprire.

| Funcție | Fără rețea |
|---|---|
| Poarta, roluri, coduri QR, pagini, GraphQL, magazia (fișier copiat), jurnalul, evenimentele, harta 3D (WebGL local), fonturile (servite de aplicație), tipărirea | merg complet |
| Emițătorul din Regie și ingestia | merg (în același proces); unealta de linie de comandă poate trimite trafic inventat la localhost |
| QM | răspunde din reguli (motorul local), cu nota „răspunsul vine din reguli, fără model”; toate unealtele de citire și comenzile merg |
| Rezumate, rapoarte, ofertele, suportul, citirea documentelor | șabloane și tipare |
| Voce | vocea browserului (`speechSynthesis`), dacă browserul are voci instalate local (de verificat pe laptopul de demo) |
| Intrarea vocală | recunoașterea de vorbire a browserului poate cere rețea (de verificat); ruta de transcriere nu merge fără ElevenLabs; rămâne scrisul |
| Mesajul artistului | „HeyGen nu este legat”; punte oprită; nu se generează clipuri |
| Creație | catalogul de unelte și răspunsurile offline ale rutei; fără placă video nu se generează; galeria în fișier sau memorie |
| Studioul fanilor și clipurile | fișierele în memorie, servite de ruta locală de blob |
| Clipuri și campanii (YouTube) | toate citirile simulate |
| Plăți și bilete | simulate, merg |

**Ce nu merge și trebuie spus public:** orice generare video HeyGen, orice rulare pe GPU, vocea ElevenLabs, textul scris de Claude. Interfața trebuie să afișeze pentru fiecare dintre ele rezerva sau mesajul din tabelele de mai sus; nu trebuie să cadă pagina.

**Recomandare pentru demonstrație.** Pornește planul B în paralel, pe un al doilea ecran, înainte de începerea prezentării; comutatorul `ai_off` și comutatorul `voice_off` de pe instanța publică dau aceeași experiență, dacă internetul este slab dar nu absent.
