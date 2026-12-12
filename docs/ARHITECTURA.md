# Cue Drop QM DIGITAL · Arhitectură propusă

Document pentru aprobare • 12 decembrie 2026

Referință tehnică locală — quantavious420maximus/cue-drop, main, 34eb1539f14b483607305865adb9fa3611dcb28a. Am identificat 93 de fișiere page.tsx și 39 de fișiere route.ts. Aceste numere descriu structura sursei. Paritatea funcțională va fi verificată prin teste.

## Limitele proiectului


```mermaid
flowchart TD
  A[Consolă și Event Control] --> D[Acces pe rol și eveniment]
  B[Magazin și Frontrow] --> D
  C[Artist și Studio] --> D
  D --> E[Server Actions și API]
  E --> F[Reguli de domeniu]
  F --> G[Stare și jurnal]
  G --> H[JSON local]
  G --> I[Supabase]
  F --> J[Adaptoare AI și media]
```

| Zonă | Responsabilitate | Verificare |
|---|---|---|
| src/app și src/proxy.ts | Rute, sesiuni și validarea cererilor | Link expirat sau rol greșit refuzat inclusiv prin API |
| src/components și src/styles | Titanium Dark, Inter, navigare, cookie RO/EN, marcaj demo | Mobil, desktop, tastatură, reîncărcare |
| src/domain și seed | Reguli, stare, jurnal și date de pornire | Aceleași date produc aceleași calcule fără rețea |
| src/twin | Hartă 3D și redarea deplasărilor | Harta și consola indică aceleași alocări |
| src/lib | Integrarea serverului cu QM, media și persistența | Furnizori opriți implicit în teste și limite verificate |
| tests și e2e | Vitest și Playwright | Teste pe rol, trasee complete și verificare vizuală |

## Model de date și consistență

Evenimentul delimitează organigrama, amplasamentul, programul și permisiunile. Un post aparține unui departament și are un responsabil direct. Un incident leagă locul, observația, decizia, autorul și sarcinile. O comandă demo emite bilete identificabile individual. O scanare repetată nu acordă acces de două ori. Campaniile leagă clipurile aprobate de linkurile urmărite și comenzile atribuite.

Fiecare comandă verifică rolul și obiectul pe server, apoi salvează schimbarea împreună cu actorul, ora, motivul și ID-ul operației. La conflict se recitește versiunea și se reverifică disponibilitatea. Resetarea deschide o generație demo nouă. Jurnalul anterior rămâne separat. Local folosim .data/store.json, în teste memorie izolată, iar în Supabase tabelele scena_store, scena_events și scena_journal. Validăm concurența înainte de utilizarea simultană pe mai multe dispozitive.

## Fluxul central

```sequenceDiagram
  participant O as Organizator
  participant Q as QM
  participant D as Domeniu
  participant E as Echipa
  O->>Q: Ce probleme avem?
  Q->>D: Cere situația permisă rolului
  D-->>Q: Incidente și efective disponibile
  Q-->>O: Cifre și locații
  O->>Q: Trimite doi oameni la intrarea nord-vest
  Q->>D: Solicită alocarea în numele organizatorului
  D->>D: Verifică drepturile și disponibilitatea
  alt Alocare validă
    D->>D: Salvează decizia și sarcinile
    D-->>E: Afișează sarcinile
    D-->>O: Actualizează harta
  else Efectiv insuficient
    D-->>O: Explică deficitul fără alocare
  end
```

## Celelalte trasee de acceptare

- Fan → coadă → comandă demo → bilet → scanare → respingerea unei a doua scanări.
- Organizator → șablon → post → invitație → raport de teren → predare în jurnal.
- Artist → acord înregistrat → mesaj → aprobare → afișare pe biletele eligibile. Revocarea acordului oprește generările noi.
- Fan verificat → clip moderat → clasament → link → comandă atribuită o singură dată. Organizatorul verifică separat coada Frontrow.

## Verificare și livrare

Pentru fiecare modul în ordinea anexei, definim testul care eșuează, implementăm, rulăm Vitest, verificarea TypeScript, lint, build și Playwright. Comparăm paginile și rutele cu inventarul sursei și consemnăm diferențele. Commiturile descriu schimbările efective. Folosim un proiect Vercel separat pentru previzualizare. Serviciile cu cost necesită acord explicit. Nicio cheie reală în teste.

## Anexă · Specificația de acceptare furnizată

## ROLURILE

| **Rol**                 | **Cum intră**                                        | **Unde lucrează**                              |
| ----------------------- | ---------------------------------------------------- | ---------------------------------------------- |
| Proprietar              | parola site-ului                                     | tot, plus ghidul de testare și Regie           |
| Organizator             | link semnat sau cod QR                               | consola și Event Control                       |
| Post (omul de pe teren) | link semnat legat de un post din organigramă         | `/eu`: unde trebuie să fie, cereri, raportare  |
| Echipă                  | link semnat                                          | `/echipa`: sarcinile din deciziile de incident |
| Client (fan)            | trecerea de la platforma de bilete sau clientul demo | magazin, `/bilet/<cod>`, `/frontrow`           |
| Artist                  | link semnat pentru actul lui                         | `/artist/<act>`                                |
| Marketing               | link semnat                                          | Studio și conținutul                           |

## DATELE FESTIVALULUI

- **Organigrama:** 12 direcții, 84 de departamente, 168 de subdepartamente, 959 de posturi. Fiecare post are ID, șef direct, nivel, punct de lucru, responsabilitate, când raportează, ce escaladează și cui. Deciziile live (de exemplu „headliner întârziat”) au roluri clare: cine observă, primul responsabil, cu cine coordonează, cine decide.
- **Amplasamentul NIBIRU:**
  - **Scene:** Beach, Please! Stage, Essence Stage, Nibiru Arena, The Fool Stand-up Comedy, Eclipse Music Spot, The Bus.
  - **Sectoare:** Zona Beach, Please! Stage, Zona Nibiru Arena, Centru și Food Corner, Zona Essence și est.
  - **Porți:** Intrarea de nord-vest, Fast Lane nord-vest, Intrarea de sud-est, Fast Lane sud-est.
  - **Baruri:** 8, printre ele Bar VIP și Coffee / Bar.
  - **Altele:** Food Corner 1–10, Fashion Street 1–2, Nibiru Merch Store, 4 puncte de info, 8 blocuri sanitare, Comanda centrală.
  - **Repere de hartă:** Marea Neagră, Gara Costinești, Camping, parcări, Spital de campanie, Zona VIP, Hype Play, Amusement Park, punctele Medical și Top-up.
- **Programul 2026:** seturile reale publicate (zi, oră, scenă, artist, cu sursă).
- **Catalogul magazinului:** biletele și pachetele citite public, folosite ca date de test.

## MODULELE

Construiește-le în ordinea de mai jos. ★ = obligatoriu pentru demo.

### Temelia

1. **★ Poarta, rolurile, codurile QR:** pagina de parolă, linkuri semnate pe rol (cu expirare), coduri QR care deschid rolul pe telefon, antete de securitate, limite pentru încercări greșite.
2. **★ Magazia de date și gemenul digital:** o singură sursă pentru tot (persoane, posturi, locuri, bilete, decizii, mesaje), un jurnal de evenimente care nu se rescrie, un API intern, seed-ul cu organigrama și amplasamentul.
3. **★ Cadrul aplicației:** layoutul consolei, meniul pe grupuri, RO | EN, turul ghidat „Prezentare în 5 minute” (14 pași, care trec prin povestea demo-ului).
4. **★ Start și „Pornește de la zero”:** ghidul de testare cu toate rolurile și linkurile lor, plus un buton care readuce demo-ul la starea inițială.

### Operațiuni

5. **Evenimente și invitații:** creezi un eveniment dintr-un șablon de organigramă, generezi linkuri de invitație pe roluri.
6. **★ Structura și deciziile:** structura evenimentului, harta plată a amplasamentului, constructorul de organigramă (drag and drop, scene și zone noi) și registrul deciziilor (cine, ce, de ce, cu ce efect).
7. **Harta 3D:** festivalul în 3D, cu scenele, barurile, porțile și reperele, plus densitatea mulțimii pe sectoare. Clic pe o zonă o deschide separat, cu departamentele și obiectivele din ea.
8. **★ Event Control:** ecranul central.
   - **Cifre:** intrați, în incintă, cea mai aglomerată zonă, probleme deschise (operaționale și financiare), oameni de tură.
   - **Harta** cu straturi (Festival / Hartă plată) și panoul „Ce cere atenție”, cu probleme marcate important / de urmărit.
   - **Taburi:** Sectoare (procent de ocupare și tendință), Porți, Stocuri, Ziua.
   - **Cursorul de timp:** vezi ce a fost și ce urmează (prognoză), cu viteză 1×, 10×, 60×.
   - **Moduri:** Simulare / Live. **Butoane:** Mesaje, Evacuare (cu confirmare), Anunț participanți. Predările între ture. Programul „începe în curând”.
9. **Consola:** „Ce arde azi” (semnalele zilei, ordonate după urgență), „Creierul” (cine se ocupă de ce, cunoașterea festivalului), privirea generală.
10. **★ QM, asistentul vocal și scris:**
    - Răspunde la orice întrebare despre festival doar din date: oameni, ture, stocuri, programul, contracte, facturi, bugete, cine se ocupă de ce.
    - Execută comenzi: trimite oameni la un loc, mută, întărește, cheamă înapoi, cere reaprovizionare, anulează ultima comandă.
    - Acțiunile grele (evacuare, volum, anunț) cer întâi „Confirmi?”.
    - Camerele lui sunt simulate: numără și estimează densitatea, nu urmăresc persoane. Fiecare rol vede doar partea lui.
    - Fiecare cifră spusă vine dintr-un rezultat de unealtă, nimic din memorie. Are jurnal de conversații și voce (ElevenLabs).
11. **Mesaje, predări și jurnal:** mesagerie pe roluri și departamente, predări între ture, jurnalul de incidente cu fișa fiecărui incident.
12. **★ Oameni și acces:** posturile, invitațiile, dosarul persoanei (date demo; câmpurile personale le vede doar cine are voie).
13. **Departamente și echipa:** arborele fiecărui departament, cu titularul și oamenii de dedesubt, și ce vede fiecare șef doar pentru partea lui.
14. **★ Acreditări, poarta și teren:** acreditări pe tipuri, scanarea la poartă (bilet sau acreditare valid, folosit, refuzat), pagina `/eu` pentru omul de pe teren (unde e, ce are de făcut, „sunt la post”).

### Bani și administrativ

15. **Firme și contracte:** furnizorii, contractele cu cine a semnat pentru fiecare parte.
16. **Facturi, bugete, stoc, salarizare:** ciornă de salarizare pe niveluri (doar demo, doar pentru proprietar și organizator), bugete pe departamente, stoc cu reaprovizionare.
17. **Venituri, parteneri, raport:** veniturile pe zile și locuri, partenerii, raportul de după eveniment.
18. **Juridic:** regulamentele și găsirea contradicțiilor dintre documente.
19. **Logistică și program:** transporturi, furnizori, sarcini, programul pe scene.
20. **Recomandări și suport:** recomandări pentru fani, suport cu răspunsuri.

### Siguranță și date live

21. **Siguranța publicului:** praguri de densitate, procedura de evacuare, jurnalul incidentului.
22. **Integrare și ingestie live:** primește evenimente din sisteme externe (porți, baruri, brățări cashless) printr-un contract de integrare documentat; arată „live”, „parțial estimat” sau „de N minute fără date”.
23. **Lansare și anti-fraudă:** sala de așteptare la deschiderea vânzării, coadă corectă, detectarea boților și a rețelelor de conturi.

### Publicul

24. **★ Magazinul de bilete:** catalogul Beach, Please!, coșul, plata simulată, confirmarea comenzii.
25. **Biletul meu:** biletul cu cod, plus locația doar cu acordul fanului.
26. **Frontrow, nucleul:** contul fanului, misiunile (un label dă misiuni pentru un artist: fă un clip, adu un prieten), punctele, nivelurile Fan → Superfan → Crew, panoul organizatorului cu coada de aprobare.
27. **Frontrow, feed și magazin:** feed cu postările artiștilor (linkuri spre TikTok, Instagram, YouTube), clasamentul, magazinul de premii pe puncte.
28. **Frontrow, studioul fanului:** fanul creează clipuri din șabloane; echipa de marketing le aprobă.

### Conținut

29. **Studio pentru artiști:** materialele artistului și ale marketingului, cu aprobare.
30. **Creație:** unelte de imagine, video și audio pe un GPU RunPod (ComfyUI).
    - **Două moduri:**
      - **Spark:** alegi o unealtă, pui poza sau ideea, generezi.
      - **Synapse:** vezi și editezi workflow-ul fiecărei unelte, nod cu nod, legi workflow-uri între ele, salvezi ca al tău.
    - **Uneltele:** nume de scenă (Mic Drop, Spotlight, Pyro, Encore...), un top și categorii.
    - **Căutarea:** QM recomandă unealta potrivită doar dintre cele reale.
    - **Placa video:** butonul de conectare, oprirea automată când nu se mai folosește, galeria care păstrează rezultatele după oprire. Fanii văd doar Spark.
31. **Jackpot UGC:** conținutul fanilor strâns și montat direct în browser.
32. **Campanii de clipuri (Top 10):** organizatorul postează clipuri; fanii le editează și le postează pe conturile lor, după reguli. Clasament cu premii reale (backstage, poză cu artistul), doar cu useri verificați.
33. **Bucla:** un clip urmărit până la comanda pe care a adus-o.
34. **Telecomanda:** de pe telefon, prezentatorul conduce ecranul mare (slide-uri, Event Control, QM).
35. **Mesajul artistului:** avatarul video al artistului (HeyGen) și vocea lui (ElevenLabs), cu acord înregistrat, limită zilnică de generări și aprobarea organizatorului. Fanii îl văd pe bilet.
36. **Prezentare pe ecrane:** slide-uri pentru pitch (20 de pași, 10 în varianta scurtă), cu date vii din aplicație.
37. **★ Regie și scenarii demo:** scenarii care rulează singure povestea demo-ului (o seară grea, un incident, o lansare), plus comutatoare de urgență pentru proprietar (oprirea AI-ului, a vocii, a video-ului).

## POVESTEA DEMO-ULUI (tot ce construiești trebuie să o servească)

1. Un fan cumpără un bilet și își vede „Biletul meu”.
2. La poartă, biletul e scanat.
3. Organizatorul creează un eveniment dintr-un șablon de organigramă și invită oameni.
4. Event Control pe tot ecranul: harta, problemele, cursorul de timp.
5. Organizatorul întreabă vocal „Ce probleme avem?”, apoi „Trimite doi oameni de la securitate la intrarea de nord-vest”. Oamenii se văd mergând pe hartă.
6. Un artist trimite un mesaj video, iar fanii îl văd pe bilet.
7. Clipurile fanilor intră în clasament, iar un link urmărit duce la o comandă.
8. Frontrow: coada de aprobare a organizatorului.

