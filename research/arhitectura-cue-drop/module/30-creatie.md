# Modulul 30: Creație (imagine, video și audio pe GPU)

Prioritate la demo: **bonus**. Depinde de: [01 Poarta, roluri, QR](01-poarta-roluri-qr.md), [02 Magazia de date](02-magazie-date.md), [29 Studio pentru artiști](29-studio-artisti.md). Folosește și: [12 Oameni și acces](12-oameni.md) (posturile și sesiunile de post), [13 Departamente și arborele echipei](13-departamente-echipa.md) (șeful de departament), [28 Frontrow: studioul fanului](28-frontrow-studio-fani.md) (pagina care ține cadrul pentru fani), [10 QM](10-qm.md) (unealta de consolă care recomandă o unealtă Creație), [03 Cadrul aplicației](03-cadru-limba-tur.md) (limba RO/EN), [04 Start și reset](04-start-reset.md) (datele demo comune), [31 Jackpot UGC](31-jackpot-ugc.md) (alt consumator al studioului).
Fișiere de bază de citit înainte: [../02-stack-si-conventii.md](../02-stack-si-conventii.md), [../03-design.md](../03-design.md), [../04-date.md](../04-date.md), [../05-roluri-si-acces.md](../05-roluri-si-acces.md), [../06-integrari.md](../06-integrari.md).

Cum se citește: textele dintre ghilimele „ ” sunt texte de interfață și se copiază exact; unde dicționarul are și varianta engleză, apare lângă ea cu „EN”. `<...>` într-un șablon este un loc rezervat, descris în cuvinte. Numele cu litere mici și liniuță jos (de exemplu `cd_name`, `stops_at`) sunt nume de câmpuri sau de chei de date alese de noi, nu cod. Numele în MAJUSCULE cu liniuță jos (de exemplu `RUNPOD_API_KEY`) sunt variabile de mediu; valorile lor nu se scriu nicăieri. „Podul” este mașina cu placă video (GPU) închiriată de la RunPod, pe care rulează studioul de generare. „Pod” și „placa video” înseamnă același lucru în text. „Rularea” este o generare (o apăsare pe „Generează”). Marcajul **[G]** pune un fragment pe lista lucrurilor adăugate de lucrul „galerie și oprire automată” (registrul de rulări, galeria salvată, oprirea după 10 minute fără activitate, cronul, cererile de pornire, delegatul, estimările, bucket-ul `creatie`, accesul pentru posturile de departament); ce nu are marcaj este baza (catalogul, pornirea manuală a podului, căutarea QM, proxy-ul către pod). Comportamentul cerut este cel întreg, cu tot cu **[G]**: ambele părți sunt deja unite în aplicație.

## 1. Scop

Creație este studioul în care oamenii fac imagini, clipuri video și sunet cu 118 unelte generative. Uneltele rulează pe o placă video închiriată pe oră de la RunPod. Studioul vorbește cu podul prin serverul nostru, niciodată direct din browser. Modulul face:

1. **Catalogul de unelte** (118, cu nume de scenă, categorie, nivel în top și descriere în română) și o căutare „spune ce vrei să faci” care alege cele mai potrivite 3 unelte: cu modelul QM când există cheie, altfel prin potrivire de cuvinte (secțiunea 5.8).
2. **Două moduri de lucru**: Spark (alegi o unealtă, completezi formularul, apeși „Generează”) pentru toți și Synapse (vezi și modifici graful de noduri din spatele unei unelte) doar pentru echipă (secțiunea 3.3 și 3.9).
3. **Ciclul de viață al podului**: pornire manuală cu alegerea plăcii, așteptare până răspunde, oprire manuală cu butonul „Oprește placa video” și oprire automată după 10 minute fără activitate, niciodată în mijlocul unei generări (secțiunile 5.4, 5.6, 5.10) **[G]**.
4. **Salvarea fiecărei generări** în galerie, imediat ce se termină, ca rezultatul să rămână după oprirea podului: registru de rulări, copiere în stocare privată, galerie pe persoană, pe departament, „Marketing” și „Organizare” (secțiunile 5.5, 4.1) **[G]**.
5. **Cine vede ce**: fanul își vede doar galeria lui; fiecare departament are o galerie; marketingul are una; organizatorul și proprietarul le văd pe toate (secțiunea 5.1, regulile CRE-10 până la CRE-14) **[G]**.
6. **Cererea de pornire**: un om care nu poate porni placa (post de departament, marketing) cere pornirea; cererea ajunge la șeful departamentului sau la responsabilul ales de el, iar pentru marketing și posturile fără departament la organizator (secțiunea 5.7) **[G]**.
7. **Estimări de timp și cost**, doar din rulări măsurate, afișate lângă fiecare placă din listă (secțiunea 5.9) **[G]**.
8. **Cine poate genera și cine poate folosi uneltele care pun fața sau corpul unei persoane pe altcineva** (patru unelte, numite „unelte de schimb”): doar proprietarul, organizatorul și marketingul; regula este impusă și de server, nu doar ascunsă în ecran (CRE-08, CRE-09) **[G]**.
9. **Cronul**: o verificare programată în fiecare minut, care citește rulările în curs, salvează ce s-a terminat și oprește podul când a venit vremea, chiar dacă niciun browser nu e deschis (secțiunea 5.11) **[G]**.

### Non-scopuri

- Nu rescriem studioul de generare de pe pod: imaginea lui (un studio deschis, MIT, publicat ca imagine de container) se folosește așa cum este; modulul definește doar ce îi cere serverul nostru (secțiunea 6.1) și ce afișează cadrul nostru.
- Nu pornește niciodată placa singur și nu pornește placa la cererea unui program automat: pornirea o face un om cu drept, apăsând un buton. Costul curge doar cât timp podul există.
- Nu facem bucăți de interfață pentru a alege un fișier din galerie ca intrare a unei unelte și nu facem personaje reutilizabile cu `@nume`. Forma datelor galeriei nu le blochează (fiecare element păstrează tipul și formatul), dar nu sunt în acest modul.
- Nu ținem date personale în galerie în afară de cine a generat (identificatorul sesiunii) și ce a generat.
- Nu scalăm estimările între plăci și nu inventăm timpuri: fără măsurătoare, afișăm „încă nemăsurat”.
- Nu ștergem rezultate nesalvate prin oprirea automată: o rulare reușită, nesalvată încă, ține podul pornit (până la 3 încercări eșuate, CRE-24).
- Nu există plată reală, abonament sau contabilitate de cost în aplicație: costul afișat este doar prețul pe oră al plăcii înmulțit cu timpul scurs.

## 2. Cine îl folosește

Acces și rute: [../05-roluri-si-acces.md](../05-roluri-si-acces.md) și [01 Poarta](01-poarta-roluri-qr.md). Ecranul fanilor stă pe `/frontrow/studio` (modul 28), ecranul echipei pe `/consola/studio/fani`; ambele țin același cadru al studioului.

| Rol (sesiune) | Unde deschide Creație | Galeria în care salvează | Pornește / oprește placa | Cere pornirea | Uneltele de schimb | Vede galeriile |
|---|---|---|---|---|---|---|
| Proprietar | `/consola/studio/fani` (mod echipă) | „Organizare” | da | nu (nu are nevoie) | da | toate |
| Organizator | `/consola/studio/fani` (mod echipă) | „Organizare” | da | nu | da | toate |
| Marketing | `/consola/studio/fani` (mod echipă) | „Marketing” | nu | da, către organizator | da | doar „Marketing” |
| Post: șef de departament | `/consola/studio/fani`, doar fila Creație | a departamentului lui | da | nu | nu | doar a departamentului |
| Post: responsabilul ales de șef (delegat) | la fel | a departamentului lui | da | nu | nu | doar a departamentului |
| Post: alt post al unui departament | la fel | a departamentului lui | nu | da, către șef și delegat | nu | doar a departamentului |
| Post fără departament (de exemplu director de direcție) | la fel | „Organizare” | nu | da, către organizator | nu | doar „Organizare” |
| Fan cu cont (client cu cumpărător real) | `/frontrow/studio`, fila „Creație” | galeria personală | nu | nu | nu | doar a lui |
| Vizitator fără sesiune sau client fără cumpărător | poate deschide cadrul | nu are galerie | nu | nu | nu | nimic |
| Artist, echipă (alte roluri) | nu au cale spre rutele Creație (403 de poartă) | n/a | n/a | n/a | n/a | n/a |

Limite: un fan sau un vizitator nu vede niciodată butonul de pornire (vede doar starea, secțiunea 3.7). Uneltele de schimb nu apar în catalogul celor fără drept și rularea lor este refuzată cu 403 (CRE-09). Pe pod, fiecare persoană are propriul istoric (un cookie de vizitator derivat din parola podului și din identificatorul persoanei, CRE-04).

## 3. Ecrane

<!-- figma-start -->
Figma: fișierul proiectului (https://www.figma.com/design/WoX6lxt9fSYeIr89FUHNVB). Cadrele acestui modul (130), capturate din aplicația de referință:

- [Creație /home · desktop](https://www.figma.com/design/WoX6lxt9fSYeIr89FUHNVB?node-id=82-2) · 1440x900 · pagina 08 Studio și Creație
- [Creație /image · desktop](https://www.figma.com/design/WoX6lxt9fSYeIr89FUHNVB?node-id=210-2) · 1440x4911 · pagina 08 Studio și Creație
- [Creație /library · desktop](https://www.figma.com/design/WoX6lxt9fSYeIr89FUHNVB?node-id=209-2) · 1440x900 · pagina 08 Studio și Creație
- [Creație /spark · desktop](https://www.figma.com/design/WoX6lxt9fSYeIr89FUHNVB?node-id=83-2) · 1440x1745 · pagina 08 Studio și Creație
- [Creație /spark/audio · desktop](https://www.figma.com/design/WoX6lxt9fSYeIr89FUHNVB?node-id=207-2) · 1440x900 · pagina 08 Studio și Creație
- [Creație /spark/image · desktop](https://www.figma.com/design/WoX6lxt9fSYeIr89FUHNVB?node-id=205-2) · 1440x4911 · pagina 08 Studio și Creație
- [Creație /spark/utility · desktop](https://www.figma.com/design/WoX6lxt9fSYeIr89FUHNVB?node-id=208-2) · 1440x1314 · pagina 08 Studio și Creație
- [Creație /spark/video · desktop](https://www.figma.com/design/WoX6lxt9fSYeIr89FUHNVB?node-id=206-2) · 1440x3112 · pagina 08 Studio și Creație
- [Creație /synapse · desktop](https://www.figma.com/design/WoX6lxt9fSYeIr89FUHNVB?node-id=84-2) · 1440x5785 · pagina 08 Studio și Creație
- [Creație /synapse/billboard · desktop](https://www.figma.com/design/WoX6lxt9fSYeIr89FUHNVB?node-id=212-2) · 1440x900 · pagina 08 Studio și Creație
- [Creație /synapse/effects · desktop](https://www.figma.com/design/WoX6lxt9fSYeIr89FUHNVB?node-id=85-2) · 1440x900 · pagina 08 Studio și Creație
- [Creație /synapse/new · desktop](https://www.figma.com/design/WoX6lxt9fSYeIr89FUHNVB?node-id=211-2) · 1440x900 · pagina 08 Studio și Creație
- [Creație /app/ai-influencer · desktop](https://www.figma.com/design/WoX6lxt9fSYeIr89FUHNVB?node-id=229-2) · 1440x2416 · pagina 08 Studio și Creație
- [Creație /app/ai-influencer-photo · desktop](https://www.figma.com/design/WoX6lxt9fSYeIr89FUHNVB?node-id=230-2) · 1440x2324 · pagina 08 Studio și Creație
- [Creație /app/angles · desktop](https://www.figma.com/design/WoX6lxt9fSYeIr89FUHNVB?node-id=231-2) · 1440x900 · pagina 08 Studio și Creație
- [Creație /app/asmr-host · desktop](https://www.figma.com/design/WoX6lxt9fSYeIr89FUHNVB?node-id=293-2) · 1440x2503 · pagina 08 Studio și Creație
- [Creație /app/asmr-product · desktop](https://www.figma.com/design/WoX6lxt9fSYeIr89FUHNVB?node-id=294-2) · 1440x1835 · pagina 08 Studio și Creație
- [Creație /app/asmr-whisper · desktop](https://www.figma.com/design/WoX6lxt9fSYeIr89FUHNVB?node-id=295-2) · 1440x2482 · pagina 08 Studio și Creație
- [Creație /app/behind-the-scenes · desktop](https://www.figma.com/design/WoX6lxt9fSYeIr89FUHNVB?node-id=296-2) · 1440x2549 · pagina 08 Studio și Creație
- [Creație /app/billboard · desktop](https://www.figma.com/design/WoX6lxt9fSYeIr89FUHNVB?node-id=213-2) · 1440x900 · pagina 08 Studio și Creație
- [Creație /app/breakdown · desktop](https://www.figma.com/design/WoX6lxt9fSYeIr89FUHNVB?node-id=232-2) · 1440x900 · pagina 08 Studio și Creație
- [Creație /app/brick-toy · desktop](https://www.figma.com/design/WoX6lxt9fSYeIr89FUHNVB?node-id=233-2) · 1440x900 · pagina 08 Studio și Creație
- [Creație /app/bullet-time-scene · desktop](https://www.figma.com/design/WoX6lxt9fSYeIr89FUHNVB?node-id=292-2) · 1440x1812 · pagina 08 Studio și Creație
- [Creație /app/bullet-time-splash · desktop](https://www.figma.com/design/WoX6lxt9fSYeIr89FUHNVB?node-id=283-2) · 1440x1766 · pagina 08 Studio și Creație
- [Creație /app/bullet-time-white · desktop](https://www.figma.com/design/WoX6lxt9fSYeIr89FUHNVB?node-id=297-2) · 1440x1766 · pagina 08 Studio și Creație
- [Creație /app/burning-sunset · desktop](https://www.figma.com/design/WoX6lxt9fSYeIr89FUHNVB?node-id=234-2) · 1440x900 · pagina 08 Studio și Creație
- [Creație /app/cafe-60s · desktop](https://www.figma.com/design/WoX6lxt9fSYeIr89FUHNVB?node-id=228-2) · 1440x900 · pagina 08 Studio și Creație
- [Creație /app/camera-copy · desktop](https://www.figma.com/design/WoX6lxt9fSYeIr89FUHNVB?node-id=298-2) · 1440x1826 · pagina 08 Studio și Creație
- [Creație /app/camera-moves · desktop](https://www.figma.com/design/WoX6lxt9fSYeIr89FUHNVB?node-id=299-2) · 1440x1798 · pagina 08 Studio și Creație
- [Creație /app/chameleon · desktop](https://www.figma.com/design/WoX6lxt9fSYeIr89FUHNVB?node-id=300-2) · 1440x1902 · pagina 08 Studio și Creație
- [Creație /app/character · desktop](https://www.figma.com/design/WoX6lxt9fSYeIr89FUHNVB?node-id=240-2) · 1440x900 · pagina 08 Studio și Creație
- [Creație /app/character-3 · desktop](https://www.figma.com/design/WoX6lxt9fSYeIr89FUHNVB?node-id=235-2) · 1440x900 · pagina 08 Studio și Creație
- [Creație /app/character-swap · desktop](https://www.figma.com/design/WoX6lxt9fSYeIr89FUHNVB?node-id=236-2) · 1440x900 · pagina 08 Studio și Creație
- [Creație /app/cinema-studio · desktop](https://www.figma.com/design/WoX6lxt9fSYeIr89FUHNVB?node-id=215-2) · 1440x900 · pagina 08 Studio și Creație
- [Creație /app/cinema-video · desktop](https://www.figma.com/design/WoX6lxt9fSYeIr89FUHNVB?node-id=282-2) · 1440x1728 · pagina 08 Studio și Creație
- [Creație /app/cloud-surf · desktop](https://www.figma.com/design/WoX6lxt9fSYeIr89FUHNVB?node-id=301-2) · 1440x2482 · pagina 08 Studio și Creație
- [Creație /app/color-grade · desktop](https://www.figma.com/design/WoX6lxt9fSYeIr89FUHNVB?node-id=237-2) · 1440x900 · pagina 08 Studio și Creație
- [Creație /app/comic-book · desktop](https://www.figma.com/design/WoX6lxt9fSYeIr89FUHNVB?node-id=238-2) · 1440x900 · pagina 08 Studio și Creație
- [Creație /app/commercial-faces · desktop](https://www.figma.com/design/WoX6lxt9fSYeIr89FUHNVB?node-id=239-2) · 1440x900 · pagina 08 Studio și Creație
- [Creație /app/create-image · desktop](https://www.figma.com/design/WoX6lxt9fSYeIr89FUHNVB?node-id=216-2) · 1440x900 · pagina 08 Studio și Creație
- [Creație /app/depth-map · desktop](https://www.figma.com/design/WoX6lxt9fSYeIr89FUHNVB?node-id=330-2) · 1440x1694 · pagina 08 Studio și Creație
- [Creație /app/dub · desktop](https://www.figma.com/design/WoX6lxt9fSYeIr89FUHNVB?node-id=285-2) · 1440x2038 · pagina 08 Studio și Creație
- [Creație /app/edit · desktop](https://www.figma.com/design/WoX6lxt9fSYeIr89FUHNVB?node-id=319-2) · 1440x900 · pagina 08 Studio și Creație
- [Creație /app/edit-text · desktop](https://www.figma.com/design/WoX6lxt9fSYeIr89FUHNVB?node-id=217-2) · 1440x900 · pagina 08 Studio și Creație
- [Creație /app/effects · desktop](https://www.figma.com/design/WoX6lxt9fSYeIr89FUHNVB?node-id=279-2) · 1440x1858 · pagina 08 Studio și Creație
- [Creație /app/expand-image · desktop](https://www.figma.com/design/WoX6lxt9fSYeIr89FUHNVB?node-id=324-2) · 1440x900 · pagina 08 Studio și Creație
- [Creație /app/extend-video · desktop](https://www.figma.com/design/WoX6lxt9fSYeIr89FUHNVB?node-id=303-2) · 1440x1817 · pagina 08 Studio și Creație
- [Creație /app/face-swap · desktop](https://www.figma.com/design/WoX6lxt9fSYeIr89FUHNVB?node-id=241-2) · 1440x900 · pagina 08 Studio și Creație
- [Creație /app/fashion-factory · desktop](https://www.figma.com/design/WoX6lxt9fSYeIr89FUHNVB?node-id=242-2) · 1440x900 · pagina 08 Studio și Creație
- [Creație /app/figure-3d · desktop](https://www.figma.com/design/WoX6lxt9fSYeIr89FUHNVB?node-id=218-2) · 1440x900 · pagina 08 Studio și Creație
- [Creație /app/fridge-ad · desktop](https://www.figma.com/design/WoX6lxt9fSYeIr89FUHNVB?node-id=243-2) · 1440x900 · pagina 08 Studio și Creație
- [Creație /app/game-styles · desktop](https://www.figma.com/design/WoX6lxt9fSYeIr89FUHNVB?node-id=244-2) · 1440x900 · pagina 08 Studio și Creație
- [Creație /app/genjutsu · desktop](https://www.figma.com/design/WoX6lxt9fSYeIr89FUHNVB?node-id=304-2) · 1440x2084 · pagina 08 Studio și Creație
- [Creație /app/giallo · desktop](https://www.figma.com/design/WoX6lxt9fSYeIr89FUHNVB?node-id=246-2) · 1440x900 · pagina 08 Studio și Creație
- [Creație /app/giant-product · desktop](https://www.figma.com/design/WoX6lxt9fSYeIr89FUHNVB?node-id=224-2) · 1440x900 · pagina 08 Studio și Creație
- [Creație /app/glitter-sticker · desktop](https://www.figma.com/design/WoX6lxt9fSYeIr89FUHNVB?node-id=219-2) · 1440x900 · pagina 08 Studio și Creație
- [Creație /app/graffiti-ad · desktop](https://www.figma.com/design/WoX6lxt9fSYeIr89FUHNVB?node-id=223-2) · 1440x900 · pagina 08 Studio și Creație
- [Creație /app/h3-photo · desktop](https://www.figma.com/design/WoX6lxt9fSYeIr89FUHNVB?node-id=287-2) · 1440x1401 · pagina 08 Studio și Creație
- [Creație /app/h3-video · desktop](https://www.figma.com/design/WoX6lxt9fSYeIr89FUHNVB?node-id=286-2) · 1440x1742 · pagina 08 Studio și Creație
- [Creație /app/headshot · desktop](https://www.figma.com/design/WoX6lxt9fSYeIr89FUHNVB?node-id=226-2) · 1440x900 · pagina 08 Studio și Creație
- [Creație /app/idol · desktop](https://www.figma.com/design/WoX6lxt9fSYeIr89FUHNVB?node-id=278-2) · 1440x2503 · pagina 08 Studio și Creație
- [Creație /app/image-effects · desktop](https://www.figma.com/design/WoX6lxt9fSYeIr89FUHNVB?node-id=247-2) · 1440x900 · pagina 08 Studio și Creație
- [Creație /app/inpaint · desktop](https://www.figma.com/design/WoX6lxt9fSYeIr89FUHNVB?node-id=325-2) · 1440x2125 · pagina 08 Studio și Creație
- [Creație /app/j-magazine · desktop](https://www.figma.com/design/WoX6lxt9fSYeIr89FUHNVB?node-id=248-2) · 1440x900 · pagina 08 Studio și Creație
- [Creație /app/j-poster · desktop](https://www.figma.com/design/WoX6lxt9fSYeIr89FUHNVB?node-id=249-2) · 1440x900 · pagina 08 Studio și Creație
- [Creație /app/japanese-show · desktop](https://www.figma.com/design/WoX6lxt9fSYeIr89FUHNVB?node-id=250-2) · 1440x900 · pagina 08 Studio și Creație
- [Creație /app/kick-ad · desktop](https://www.figma.com/design/WoX6lxt9fSYeIr89FUHNVB?node-id=305-2) · 1440x1745 · pagina 08 Studio și Creație
- [Creație /app/macro-product · desktop](https://www.figma.com/design/WoX6lxt9fSYeIr89FUHNVB?node-id=251-2) · 1440x900 · pagina 08 Studio și Creație
- [Creație /app/macro-scene · desktop](https://www.figma.com/design/WoX6lxt9fSYeIr89FUHNVB?node-id=252-2) · 1440x900 · pagina 08 Studio și Creație
- [Creație /app/magic-button · desktop](https://www.figma.com/design/WoX6lxt9fSYeIr89FUHNVB?node-id=306-2) · 1440x1745 · pagina 08 Studio și Creație
- [Creație /app/mascot · desktop](https://www.figma.com/design/WoX6lxt9fSYeIr89FUHNVB?node-id=222-2) · 1440x900 · pagina 08 Studio și Creație
- [Creație /app/melting-doodle · desktop](https://www.figma.com/design/WoX6lxt9fSYeIr89FUHNVB?node-id=307-2) · 1440x2503 · pagina 08 Studio și Creație
- [Creație /app/meme · desktop](https://www.figma.com/design/WoX6lxt9fSYeIr89FUHNVB?node-id=220-2) · 1440x900 · pagina 08 Studio și Creație
- [Creație /app/micro-beasts · desktop](https://www.figma.com/design/WoX6lxt9fSYeIr89FUHNVB?node-id=253-2) · 1440x900 · pagina 08 Studio și Creație
- [Creație /app/mixed-media · desktop](https://www.figma.com/design/WoX6lxt9fSYeIr89FUHNVB?node-id=308-2) · 1440x1630 · pagina 08 Studio și Creație
- [Creație /app/moodboard · desktop](https://www.figma.com/design/WoX6lxt9fSYeIr89FUHNVB?node-id=254-2) · 1440x900 · pagina 08 Studio și Creație
- [Creație /app/morph · desktop](https://www.figma.com/design/WoX6lxt9fSYeIr89FUHNVB?node-id=290-2) · 1440x1894 · pagina 08 Studio și Creație
- [Creație /app/moss-image · desktop](https://www.figma.com/design/WoX6lxt9fSYeIr89FUHNVB?node-id=276-2) · 1440x900 · pagina 08 Studio și Creație
- [Creație /app/motion-transfer · desktop](https://www.figma.com/design/WoX6lxt9fSYeIr89FUHNVB?node-id=288-2) · 1440x2020 · pagina 08 Studio și Creație
- [Creație /app/mukbang · desktop](https://www.figma.com/design/WoX6lxt9fSYeIr89FUHNVB?node-id=309-2) · 1440x2482 · pagina 08 Studio și Creație
- [Creație /app/mural · desktop](https://www.figma.com/design/WoX6lxt9fSYeIr89FUHNVB?node-id=214-2) · 1440x900 · pagina 08 Studio și Creație
- [Creație /app/music · desktop](https://www.figma.com/design/WoX6lxt9fSYeIr89FUHNVB?node-id=317-2) · 1440x900 · pagina 08 Studio și Creație
- [Creație /app/outfit-shot · desktop](https://www.figma.com/design/WoX6lxt9fSYeIr89FUHNVB?node-id=255-2) · 1440x900 · pagina 08 Studio și Creație
- [Creație /app/outfit-swap · desktop](https://www.figma.com/design/WoX6lxt9fSYeIr89FUHNVB?node-id=256-2) · 1440x900 · pagina 08 Studio și Creație
- [Creație /app/outfit-vending · desktop](https://www.figma.com/design/WoX6lxt9fSYeIr89FUHNVB?node-id=257-2) · 1440x900 · pagina 08 Studio și Creație
- [Creație /app/packshot · desktop](https://www.figma.com/design/WoX6lxt9fSYeIr89FUHNVB?node-id=258-2) · 1440x900 · pagina 08 Studio și Creație
- [Creație /app/paint-app · desktop](https://www.figma.com/design/WoX6lxt9fSYeIr89FUHNVB?node-id=259-2) · 1440x900 · pagina 08 Studio și Creație
- [Creație /app/photodump · desktop](https://www.figma.com/design/WoX6lxt9fSYeIr89FUHNVB?node-id=221-2) · 1440x2390 · pagina 08 Studio și Creație
- [Creație /app/pixel-game · desktop](https://www.figma.com/design/WoX6lxt9fSYeIr89FUHNVB?node-id=260-2) · 1440x900 · pagina 08 Studio și Creație
- [Creație /app/plushie · desktop](https://www.figma.com/design/WoX6lxt9fSYeIr89FUHNVB?node-id=261-2) · 1440x900 · pagina 08 Studio și Creație
- [Creație /app/poster · desktop](https://www.figma.com/design/WoX6lxt9fSYeIr89FUHNVB?node-id=262-2) · 1440x900 · pagina 08 Studio și Creație
- [Creație /app/product-shot · desktop](https://www.figma.com/design/WoX6lxt9fSYeIr89FUHNVB?node-id=225-2) · 1440x900 · pagina 08 Studio și Creație
- [Creație /app/rap-video · desktop](https://www.figma.com/design/WoX6lxt9fSYeIr89FUHNVB?node-id=277-2) · 1440x2504 · pagina 08 Studio și Creație
- [Creație /app/recast · desktop](https://www.figma.com/design/WoX6lxt9fSYeIr89FUHNVB?node-id=311-2) · 1440x2025 · pagina 08 Studio și Creație
- [Creație /app/reframe · desktop](https://www.figma.com/design/WoX6lxt9fSYeIr89FUHNVB?node-id=323-2) · 1440x1791 · pagina 08 Studio și Creație
- [Creație /app/relight · desktop](https://www.figma.com/design/WoX6lxt9fSYeIr89FUHNVB?node-id=263-2) · 1440x900 · pagina 08 Studio și Creație
- [Creație /app/remove-bg · desktop](https://www.figma.com/design/WoX6lxt9fSYeIr89FUHNVB?node-id=320-2) · 1440x1524 · pagina 08 Studio și Creație
- [Creație /app/renaissance · desktop](https://www.figma.com/design/WoX6lxt9fSYeIr89FUHNVB?node-id=264-2) · 1440x900 · pagina 08 Studio și Creație
- [Creație /app/render-3d · desktop](https://www.figma.com/design/WoX6lxt9fSYeIr89FUHNVB?node-id=227-2) · 1440x900 · pagina 08 Studio și Creație
- [Creație /app/reshoot · desktop](https://www.figma.com/design/WoX6lxt9fSYeIr89FUHNVB?node-id=310-2) · 1440x1824 · pagina 08 Studio și Creație
- [Creație /app/roller-coaster · desktop](https://www.figma.com/design/WoX6lxt9fSYeIr89FUHNVB?node-id=312-2) · 1440x2482 · pagina 08 Studio și Creație
- [Creație /app/sdr-hdr · desktop](https://www.figma.com/design/WoX6lxt9fSYeIr89FUHNVB?node-id=331-2) · 1440x1630 · pagina 08 Studio și Creație
- [Creație /app/sfx · desktop](https://www.figma.com/design/WoX6lxt9fSYeIr89FUHNVB?node-id=318-2) · 1440x900 · pagina 08 Studio și Creație
- [Creație /app/shots · desktop](https://www.figma.com/design/WoX6lxt9fSYeIr89FUHNVB?node-id=265-2) · 1440x900 · pagina 08 Studio și Creație
- [Creație /app/sketch-to-real · desktop](https://www.figma.com/design/WoX6lxt9fSYeIr89FUHNVB?node-id=266-2) · 1440x900 · pagina 08 Studio și Creație
- [Creație /app/skin-enhancer · desktop](https://www.figma.com/design/WoX6lxt9fSYeIr89FUHNVB?node-id=328-2) · 1440x900 · pagina 08 Studio și Creație
- [Creație /app/smooth · desktop](https://www.figma.com/design/WoX6lxt9fSYeIr89FUHNVB?node-id=327-2) · 1440x1330 · pagina 08 Studio și Creație
- [Creație /app/speak · desktop](https://www.figma.com/design/WoX6lxt9fSYeIr89FUHNVB?node-id=86-2) · 1440x2043 · pagina 08 Studio și Creație
- [Creație /app/storm-creature · desktop](https://www.figma.com/design/WoX6lxt9fSYeIr89FUHNVB?node-id=313-2) · 1440x2503 · pagina 08 Studio și Creație
- [Creație /app/style-reference · desktop](https://www.figma.com/design/WoX6lxt9fSYeIr89FUHNVB?node-id=267-2) · 1440x900 · pagina 08 Studio și Creație
- [Creație /app/style-snap · desktop](https://www.figma.com/design/WoX6lxt9fSYeIr89FUHNVB?node-id=268-2) · 1440x900 · pagina 08 Studio și Creație
- [Creație /app/styles · desktop](https://www.figma.com/design/WoX6lxt9fSYeIr89FUHNVB?node-id=269-2) · 1440x900 · pagina 08 Studio și Creație
- [Creație /app/talking · desktop](https://www.figma.com/design/WoX6lxt9fSYeIr89FUHNVB?node-id=280-2) · 1440x2023 · pagina 08 Studio și Creație
- [Creație /app/transitions · desktop](https://www.figma.com/design/WoX6lxt9fSYeIr89FUHNVB?node-id=289-2) · 1440x1819 · pagina 08 Studio și Creație
- [Creație /app/truck-ad · desktop](https://www.figma.com/design/WoX6lxt9fSYeIr89FUHNVB?node-id=314-2) · 1440x1745 · pagina 08 Studio și Creație
- [Creație /app/try-on · desktop](https://www.figma.com/design/WoX6lxt9fSYeIr89FUHNVB?node-id=272-2) · 1440x900 · pagina 08 Studio și Creație
- [Creație /app/ugc-shot · desktop](https://www.figma.com/design/WoX6lxt9fSYeIr89FUHNVB?node-id=270-2) · 1440x900 · pagina 08 Studio și Creație
- [Creație /app/upscale · desktop](https://www.figma.com/design/WoX6lxt9fSYeIr89FUHNVB?node-id=321-2) · 1440x1550 · pagina 08 Studio și Creație
- [Creație /app/upscale-video · desktop](https://www.figma.com/design/WoX6lxt9fSYeIr89FUHNVB?node-id=322-2) · 1440x1589 · pagina 08 Studio și Creație
- [Creație /app/vfx-clean-plate · desktop](https://www.figma.com/design/WoX6lxt9fSYeIr89FUHNVB?node-id=329-2) · 1440x2113 · pagina 08 Studio și Creație
- [Creație /app/vfx-day-to-night · desktop](https://www.figma.com/design/WoX6lxt9fSYeIr89FUHNVB?node-id=302-2) · 1440x2114 · pagina 08 Studio și Creație
- [Creație /app/vfx-water · desktop](https://www.figma.com/design/WoX6lxt9fSYeIr89FUHNVB?node-id=316-2) · 1440x2140 · pagina 08 Studio și Creație
- [Creație /app/victory-card · desktop](https://www.figma.com/design/WoX6lxt9fSYeIr89FUHNVB?node-id=271-2) · 1440x900 · pagina 08 Studio și Creație
- [Creație /app/video · desktop](https://www.figma.com/design/WoX6lxt9fSYeIr89FUHNVB?node-id=281-2) · 1440x1663 · pagina 08 Studio și Creație
- [Creație /app/video-remove-bg · desktop](https://www.figma.com/design/WoX6lxt9fSYeIr89FUHNVB?node-id=326-2) · 1440x1753 · pagina 08 Studio și Creație
- [Creație /app/video-t2v · desktop](https://www.figma.com/design/WoX6lxt9fSYeIr89FUHNVB?node-id=291-2) · 1440x1742 · pagina 08 Studio și Creație
- [Creație /app/volcano-ad · desktop](https://www.figma.com/design/WoX6lxt9fSYeIr89FUHNVB?node-id=284-2) · 1440x1791 · pagina 08 Studio și Creație
- [Creație /app/whats-next · desktop](https://www.figma.com/design/WoX6lxt9fSYeIr89FUHNVB?node-id=273-2) · 1440x900 · pagina 08 Studio și Creație
- [Creație /app/z-image · desktop](https://www.figma.com/design/WoX6lxt9fSYeIr89FUHNVB?node-id=274-2) · 1440x900 · pagina 08 Studio și Creație
- [Creație /app/zooms · desktop](https://www.figma.com/design/WoX6lxt9fSYeIr89FUHNVB?node-id=275-2) · 1440x900 · pagina 08 Studio și Creație
<!-- figma-end -->

Creație are două straturi. Stratul **paginii** (ținut de modulul 28 pentru fani și de acest modul pentru echipă) este o pagină a aplicației cu un cadru încorporat. Stratul **studioului** este o aplicație web proprie, servită sub `/studio/creatie/index.html`, care apare în cadru (și care poate fi deschisă și singură). Studioul vorbește cu serverul nostru doar prin `/api/studio/creatie/...` (secțiunea 5.2). Un constructor care reface studioul de la zero trebuie să respecte textele, rutele de hash, stările și rutele API din acest capitol; aspectul exact urmează designul comun ([../03-design.md](../03-design.md)): temă de noapte, carduri mari cu miniaturi, colțuri rotunjite.

Limba: în cadru, studioul preia limba paginii părinte (atributul de limbă al documentului), altfel folosește româna. Ambele limbi, RO și EN, trebuie să funcționeze; textele de mai jos sunt date în RO cu EN lângă.

### 3.1 Cadrul în pagini

| Element | Text RO | EN | Poziție | Acțiune | data-testid |
|---|---|---|---|---|---|
| Cadrul (iframe) | titlu pentru cititoare de ecran: „Creație: aplicațiile de imagine, video și sunet” | „Create: the image, video and sound apps” | ocupă tot spațiul rămas sub filele paginii; pe pagina echipei și a postului ocupă tot ecranul sub bara consolei; în pagina fanului are înălțimea ecranului minus 13 rem, minim 36 rem; fără margine, colțuri rotunjite | încarcă adresa cadrului (mai jos) | `fs-creatie` |
| Fila „Creație” | „Creație” | „Create” | prima filă a ambelor studiouri | arată cadrul | n/a |

Adresa cadrului: `/studio/creatie/index.html?cine=fan` pentru fani sau `?cine=echipa` pentru echipă. Dacă pagina primește în adresă parametrul `unealta=<id>` și id-ul este o unealtă reală din catalog (nu una dintre cele două uneltele de test) și, pentru cei fără drept la uneltele de schimb, nu este una dintre cele patru de schimb, adresa cadrului primește la final `#/app/<id>` (studioul se deschide direct pe unealta aceea). Un id necunoscut, cu caractere ciudate sau o unealtă de schimb pentru un om fără drept este ignorat: cadrul se deschide pe pagina de pornire. Linkul `/consola/studio/fani?unealta=<id>` este cel pe care îl dă QM din consolă (modulul 10).

Pagina fanului (`/frontrow/studio`): fanul cu cont vede filele „Creație”, „Explorează” și „Galeria mea”, iar fila „Creație” este cea implicită (detaliile paginii sunt în [28](28-frontrow-studio-fani.md)). Un om fără cont de fan vede doar „Intră în Frontrow ca să folosești studioul.” (EN „Enter Frontrow to use the studio.”), nu cadrul.

Pagina echipei (`/consola/studio/fani`): proprietarul, organizatorul și marketingul văd filele „Creație”, „Explorează”, „Toate clipurile”, „De aprobat · <n>”, „Setări” (doar proprietar și organizator) și „Montaj și clipurile artiștilor” (nu și marketingul). Fila implicită este „Creație”. Un **post** (sesiune de post) cu o galerie și mod de echipă vede doar fila „Creație”, orice valoare ar avea parametrul `tab` din adresă. Un post fără galerie (postul nu mai există în date) primește pagina „nu există” (404). Orice alt rol primește 404.

Stări ale cadrului: *încărcare*: studioul afișează spațiul gol până se încarcă catalogul; *eroare*: dacă catalogul nu se încarcă, cardurile lipsesc și apare o notificare; *telefon (sub 768 px)*: cadrul rămâne pe toată lățimea, iar în interior meniul lateral devine un buton „Meniu” cu aceleași legături, iar cardurile se aranjează pe câte o coloană (numărul de coloane = lățimea împărțită la 250 px, minim una); *fără drept*: ca mai sus (404 sau mesajul de intrare).

### 3.2 Bara și meniul studioului

Studioul are o bară laterală (pe ecran lat) sau butonul „Meniu” (pe telefon) și o bară de sus. Legăturile din meniu, în ordine:

| Legătură | Text | Duce la | Doar echipă |
|---|---|---|---|
| 1 | „Spark” | `#/spark` | nu |
| 2 | „Imagine” (EN „Image”) | `#/spark/image` | nu |
| 3 | „Video” | `#/spark/video` | nu |
| 4 | „Audio” | `#/spark/audio` | nu |
| 5 | „Utilitare” (EN „Utilities”) | `#/spark/utility` | nu |
| 6 | „Synapse” | `#/synapse` | da (fanii nu o văd) |
| 7 | „Bibliotecă” (EN „Library”) | `#/library` | nu |

În subsolul meniului lateral este un chip cu starea plăcii video care duce la harta VRAM (`#/vram`; această hartă ține memoria plăcii: ca atare, versiunea „lite” sau cu RAM; este moștenită de la studioul de pe pod și este opțională în reconstrucție, vezi CRE-39). Sus, în stânga: butonul „Meniu” (doar pe telefon) și, doar pentru echipă, comutatorul de mod cu două legături „Spark” și „Synapse” (clasă `mode-switch`; legătura modului curent are `aria-current="page"`; dintr-o unealtă, comutatorul duce la graful acelei unelte și înapoi). Sus, în dreapta: butonul plăcii video (secțiunea 3.7) și butonul „Creează” (EN „Create”) care duce la `#/image` (care redirecționează la `#/spark/image`).

Rute de hash și redirecționări:

| Hash | Ecran |
|---|---|
| `#/` sau gol | echipă: „Alege cum lucrezi” (3.3); fan: redirecționare la `#/spark` |
| `#/spark` | Spark acasă (3.4) |
| `#/spark/<image, video, audio, utility>` | categoria (3.5) |
| `#/image`, `#/video`, `#/audio` | redirecționare la `#/spark/<categorie>` |
| `#/app/<id>` | unealta (3.6) |
| `#/synapse`, `#/synapse/<id>`, `#/synapse/new`, `#/synapse/mine/<cheie>` | Synapse (3.9); un fan este redirecționat la `#/spark` |
| `#/apps` | magazinul de unelte (lista tuturor, opțional) |
| `#/library` | Biblioteca (3.8) |
| `#/vram` | harta VRAM (opțional) |

Titlul documentului: „Cue Drop Studio”; în pagina unei unelte: „<nume> · Cue Drop Studio”. Când studioul e în cadru, își ascunde sigla și bara proprii pentru că pagina părinte are bara consolei.

### 3.3 „Alege cum lucrezi” (doar echipă, `#/`)

| Element | Text RO | EN | Acțiune | Clasă (folosită de teste) |
|---|---|---|---|---|
| Titlu | „Alege cum lucrezi” | „Choose your mode” | n/a | n/a |
| Card 1 | etichetă „Mod”; titlu „Spark”; linie „Choose a tool. Make it yours.”; text „118 de unelte gata de folosit. Alegi una, pui poza sau ideea, apeși Generează.”; buton „Intră” | EN text: „118 ready tools. Pick one, add your photo or idea, press Generate.”; buton „Enter” | duce la `#/spark` | `mode-card` |
| Card 2 | etichetă „Mod”; titlu „Synapse”; linie „Shape an idea into a workflow.”; text „Vezi workflow-ul complet din spatele oricărei unelte, nod cu nod, și modifică-l.”; buton „Intră” | EN: „See the full workflow behind any tool, node by node, and change it.” | duce la `#/synapse` | `mode-card` |

Cele două linii în engleză („Choose a tool. Make it yours.” și „Shape an idea into a workflow.”) rămân în engleză și în versiunea RO. Pe cardul Spark apare miniatura exemplului uneltei „Pyro”; pe cardul Synapse un desen al graficului de noduri al aceleiași unelte (decor, fără acțiune). Numărul din text este numărul real de unelte din catalog (118). Exact două carduri trebuie să existe (testul de browser numără `mode-card` = 2).

### 3.4 Spark acasă (`#/spark`)

De sus în jos:

1. **Bara QM** (clasă `qm-bar`): un avatar cu textul „QM”; o casetă de text cu 2 rânduri, substituent „Spune-i lui QM ce vrei să creezi. De exemplu: vreau ca artistul să le spună fanilor că ne vedem vineri” (EN „Tell QM what you want to make. For example: I want the artist to tell the fans we'll see them on Friday”); butonul „Întreabă” (EN „Ask”). Sub ele o notă: „QM alege doar dintre uneltele reale ale studioului.” (EN „QM only picks from the studio's real tools.”) și zona de răspuns. Tasta Enter (fără Shift) trimite; Shift+Enter face rând nou. Text gol sau o cerere deja în curs nu fac nimic.
2. **Cele 4 categorii** (clasă `cat-card`, exact 4): „Imagine” (subtitlu „Afișe, portrete, produse și stiluri”), „Video” („Clipuri din poze, efecte, scene de film”), „Audio” („Piese și efecte sonore”), „Utilitare” („Fundal, calitate, format, retuș”). EN: „Image” („Posters, portraits, products and styles”), „Video” („Clips from photos, effects, film scenes”), „Audio” („Songs and sound effects”), „Utilities” („Background, quality, format, retouch”). Fiecare card are miniatura exemplului primei unelte a categoriei (video-ul pornește la trecerea mouse-ului) și o etichetă „<n> unelte” (EN „<n> tools”). Clic duce la `#/spark/<categorie>`.
3. **„Cele mai bune”** (EN „The best”) cu subtitlul „Primele 12 din top, după rezultatele reale.” (EN „The top 12, judged on real results.”): cardurile celor 12 unelte din nivelul 0, în ordinea din secțiunea 4.4.

Răspunsul QM (după „Întreabă”): în timpul cererii apare „QM caută…” (EN „QM is looking…”). Cu rezultat: un card mare pentru cea mai bună unealtă (miniatura exemplului, eticheta „QM”, numele de scenă, motivul sau, în lipsă, descrierea, butonul „Folosește” EN „Use it”) și câte un buton pentru fiecare alternativă (nume plus motiv). „Folosește” deschide `#/app/<id>` și pune textul cerut în prima casetă de text a uneltei. Nota de sub bară devine: după un răspuns de la model „Ales de QM dintre uneltele reale ale studioului.” (EN „Picked by QM from the studio's real tools.”); după căutarea de cuvinte „Căutare după cuvinte (QM nu a răspuns acum).” (EN „Word search (QM did not answer just now).”); dacă limita zilnică e depășită „Ai folosit azi toate întrebările către QM. Până mâine caut după cuvinte.” (EN „You used all of today's questions to QM. Until tomorrow I match words.”). Fără nicio unealtă potrivită: „Nu am găsit o unealtă potrivită. Încearcă să descrii altfel.” (EN „No matching tool. Try describing it differently.”). Dacă cererea către server cade, studioul face singur aceeași căutare de cuvinte local și o afișează ca „cuvinte”.

### 3.5 Categoria (`#/spark/<categorie>`)

Titlu mare cu numele categoriei, sub el subtitlul categoriei urmat de „ · <n> unelte” (EN „ tools”), apoi grila cardurilor uneltelor categoriei, ordonate după rang (secțiunea 4.4); cele din nivelul 0 primesc clasa `hero-tier` (evidențiere). Un card: miniatura exemplului, numele de scenă, descrierea. Clic: `#/app/<id>`. O categorie necunoscută în adresă cade pe prima (Imagine).

### 3.6 Unealta (`#/app/<id>`)

Formularul uneltei este generat din câmpurile `inputs` ale uneltei (secțiunea 4.4). Pe scurt, de sus în jos: numele de scenă și descrierea; zonele de încărcare (imagine, video, audio) cu textele „Adaugă o imagine” / „Adaugă un video” / „Adaugă audio” (EN „Add an image”...), sugestia „Dă clic, trage aici sau lipește”, limita „până la <n> MB” și durata „<a>-<b> s”, butoanele „Înlocuiește” și „Elimină”; câmpuri text și text lung (substituent pentru prompt „Descrie scena pe care ți-o imaginezi”); liste de alegere; glisoare; comutatoare; „Seed” cu „Aleatoriu” și „Folosește ultimul” (ajutor „Același seed și aceleași setări dau același rezultat.”); „Presetare” cu „Niciuna”; secțiunea „Avansat”; numărul de „Generări” (1 până la 4); butonul **„Generează”** (EN „Generate”) și, dedesubt, istoricul uneltei, exemplul din testele autorilor („Exemplu din testele autorilor”, „Încarcă acest exemplu”) și „Cum funcționează”.

Apăsarea pe „Generează”:

1. Se verifică intrările obligatorii. Lipsește o imagine, un video sau un audio: notificare de eroare „Adaugă mai întâi <eticheta>” (EN „Add <label> first”). Lipsește un text: „Scrie mai întâi <eticheta>” (EN „Write <label> first”). Câmpul lipsă se marchează. Nu se trimite nimic.
2. Se trimit `n` rulări (n = valoarea „Generări”, între 1 și 4), una după alta, fiecare ca formular multipart către `POST /api/studio/creatie/apps/<id>/run`. Seed-ul se omite dacă e „Aleatoriu” (sau dacă n este mai mare ca 1). Un câmp gol se omite, cu excepția unei liste cu opțiunea „oricare” (valoarea goală), care se trimite goală. Comutatoarele se trimit „true” sau „false”. Câmpurile cu alegere multiplă se trimit ca listă JSON.
3. La succes: notificarea „<nume> a pornit” (EN „<nume> started”). Rularea apare imediat în istoricul de dedesubt și în Bibliotecă la „în curs”; studioul întreabă serverul la ~1,2 secunde despre rulările neterminate până se termină.
4. La eroare: notificare de eroare cu textul serverului. Dacă statusul este 503 (placa e oprită), se deschide și panoul plăcii video (secțiunea 3.7) cu estimările uneltei. Dacă statusul este 403, mesajul serverului apare în notificare (secțiunile 5.3 și 5.4).

### 3.7 Butonul plăcii video, banda de sub bară și panoul

Butonul din bara de sus (clase `gpu pod`; clasa de stare se adaugă după el). Starea și textul lui:

| Situația | Clasă de stare | Text RO | EN |
|---|---|---|---|
| nu s-au încărcat încă datele | n/a | „…” | „…” |
| fără pod, cheia RunPod lipsește și lista e goală | `error` | „Placă indisponibilă” | „GPU unavailable” |
| fără pod, omul poate porni | `off` | „Pornește placa video” | „Start GPU” |
| fără pod, omul nu poate porni | `idle` | „Placa video e oprită” | „GPU is off” |
| pod în pornire | `waking` | „Pornește · <placă>” | „Starting · <placă>” |
| pod în oprire | `waking` | „Se oprește…” | „Stopping…” |
| pod gata | `warm` | „<placă> · $<preț>/h” (de exemplu „RTX A6000 · $0.69/h”) | la fel |

Starea se citește de la server (`GET /api/studio/creatie/pod`, cu `?unealta=<id>` când e deschisă o unealtă): imediat la încărcare, apoi la 4 secunde cât podul pornește sau se oprește, la 30 de secunde cât e gata, la 20 de secunde în rest. Când podul trece în sau din „gata”, studioul reîncarcă și starea aplicațiilor.

**Banda** (clasa `pod-band`, rol „status”, lipită sub bara de sus, vizibilă doar cât există un pod; se redesenează la 15 secunde): 

- *Pod în pornire*: punct pulsatoriu, text îngroșat „<placă> pornește pe RunPod” (EN „<placă> is starting on RunPod”), apoi „ · chiar acum” sau „ · de <n> min” (EN „just now” / „<n> min so far”) și „ · prima pornire durează cam 5 minute · $<preț>/h, se plătește de acum” (EN „ · the first start takes about 5 minutes · $<preț>/h, billed from now”). Minutele sunt timpul scurs de la momentul `since` al podului, rotunjit în jos.
- *Pod în oprire*: „Se oprește placa…” (EN „Stopping the GPU…”).
- *Pod gata* (atribut `data-state="ready"`): „Placa video <placă> e pornită” (EN „GPU <placă> is on”), apoi ` · <notă de oprire> · <cost> până acum` (EN „$<cost> so far”) și, doar dacă omul poate opri placa, butonul „Oprește placa video” (EN „Stop the GPU”) aliniat la dreapta. Nota de oprire: dacă o generare rulează „rulează o generare, nu se oprește în timpul ei”; dacă se copiază rezultate „copiază rezultatele în galerie, apoi se oprește”; altfel „se oprește singură în <n> min” (n = minutele rămase, rotunjite în sus) sau, la zero, „se oprește singură acum”. EN: „a generation is running, it will not stop during it” / „copying results to the gallery, then it stops” / „stops by itself in <n> min” / „stops by itself now”.

**Panoul** (se deschide la clic pe buton, lângă el, aliniat la dreapta; se redesenează după fiecare întrebare la server). Conținutul, de sus în jos, după situație:

- *Pod existent*: o linie „<placă> e pornită. Toate uneltele rulează pe ea.” (EN „<placă> is on. Every app runs on it.”) sau „<placă> pornește pe RunPod. Prima pornire durează câteva minute.” (EN „... is starting on RunPod. The first start takes a few minutes.”) sau „Placa se oprește.” (EN „The GPU is stopping.”); linia „$<preț>/h · din <hh:mm> · $<cost> până acum” (EN „... · since <hh:mm> · $<cost> so far”); când e gata și există notă de oprire, nota; linia de estimare pentru unealta deschisă (vezi mai jos); și, dacă omul poate opri și podul nu se oprește deja, butonul „Oprește placa video” (clasă `danger`, pictogramă de stop).
- *Fără pod, eroare și fără listă*: eroarea serverului, în culoarea de eroare.
- *Fără pod, omul nu poate nici porni, nici cere*: „Intră cu contul tău ca să generezi.” (EN „Sign in with your account to generate.”) dacă serverul spune că nu poate genera (vizitator sau client fără cumpărător), altfel „Placa video e oprită acum. Revino puțin mai târziu.” (EN „The GPU is off right now. Come back a little later.”).
- *Fără pod, lista goală*: „RunPod nu are acum nicio placă liberă. Încearcă din nou peste un minut.” (EN „RunPod has no GPU free right now. Try again in a minute.”).
- *Fără pod, cu listă*: o explicație („Plăcile RunPod care pot porni acum, cu modelele deja pe volum. Se plătește pe oră și se oprește singură după 10 minute fără nicio generare.” pentru cei care pot porni; „Plăcile care pot porni acum. Nu o poți porni tu: cere pornirea, iar șeful departamentului sau responsabilul ales de el o pornește.” pentru cei care doar cer; EN „RunPod GPUs that can start now, with the models already on the volume. Billed by the hour; it stops by itself after 10 minutes without a generation.” și „The GPUs that can start now. You cannot start one: ask, and your department head or the person they chose starts it.”), apoi un rând pe placă (buton, dezactivat pentru cine nu poate porni): numele îngroșat, dedesubt „<memorie> GB · <disponibilitate>” unde disponibilitatea este „Multe libere” (HIGH), „Câteva libere” (MEDIUM), „Puține libere” (LOW) (EN „Plenty free”, „Some free”, „Few free”), dedesubt linia de estimare, iar în dreapta prețul „$<preț>/h”. Dacă există estimări, sub listă „plus pornirea plăcii, cam 5 minute, nemăsurată” (EN „plus starting the GPU, about 5 minutes, not measured”). Cine poate porni vede butonul verde „Alege o placă” (EN „Pick a GPU”) până alege una, apoi „Pornește <placă> · $<preț>/h” (EN „Start <placă> · $<preț>/h”); apăsarea trimite pornirea și închide panoul. Cine poate doar cere vede butonul „Cere pornirea” (EN „Ask to start it”); după ce a cerut, în loc de buton: „Ai cerut pornirea la <hh:mm>. Șeful departamentului primește cererea.” (EN „You asked at <hh:mm>. Your department head has the request.”); după trimitere apare notificarea „Cererea a fost trimisă.” (EN „Request sent.”).
- *Linia de estimare* pentru o placă: fără măsurătoare „încă nemăsurat pentru unealta aceasta” (EN „not measured yet for this app”); cu măsurători „cam <m> min · cam $<c> · din <n> măsurători” (EN „about <m> min · about $<c> · from <n> runs”), cu zecimala ca virgulă în RO, iar dacă cifra include încărcarea modelului se adaugă „ · cu încărcarea modelului” (EN „with loading the model”).
- *Extra, la sfârșitul panoului*: pentru cine poate porni, dacă există cereri deschise: titlul „Cereri de pornire” (EN „Requests to start”) și câte o linie „<cine> · <hh:mm>” urmată, dacă cererea a numit o unealtă, de „ · <id unealtă>”; pentru organizator și proprietar, dacă o rulare reușită n-a putut fi copiată: „Nu s-au putut copia în galerie” (EN „Could not be copied to the gallery”) urmat de „ · <unealtă>: <eroare>” pentru fiecare, în culoarea de eroare; pentru șeful unui departament: lista „Cine mai poate porni placa în departamentul tău” (EN „Who else may start the GPU in your department”) cu opțiunea „Doar eu” (EN „Only me”) și posturile departamentului (fără șef), ordonate alfabetic după titlu; la schimbare se trimite alegerea și apare „Salvat.” (EN „Saved.”).

Butonul „Oprește placa video”: trimite oprirea. Dacă serverul răspunde 409 cu mesaj despre o generare în curs, studioul întreabă „O generare rulează acum. Dacă oprești placa, generarea se pierde. Oprești totuși?” (EN „A generation is running. Stopping the GPU loses it. Stop anyway?”); la „da” retrimite oprirea cu parametrul `fortat=1`. La succes: notificarea „Placa video s-a oprit. Rezultatele sunt în galerie.” (EN „The GPU stopped. The results are in the gallery.”) și panoul se închide. Altă eroare: notificare de eroare cu textul serverului.

### 3.8 Biblioteca (`#/library`)

Titlu „Bibliotecă” (EN „Library”); subtitlu „Tot ce generezi se salvează aici automat și rămâne și după ce placa video se oprește.” (EN „Everything you generate is saved here automatically and stays after the GPU stops.”). Două file: „Generările mele” (EN „My generations”, implicită) și „Exemple din testele autorilor” (EN „Lab examples”; exemplele aduse de studio, nu de galerie). Butoane-pastilă de filtrare: dacă omul vede mai mult de o galerie, „Toate galeriile” (EN „All galleries”) și câte unul pe galerie, „<nume galerie> · <număr>”; dacă sunt elemente de la mai mult de o unealtă, „Toate uneltele” (EN „All apps”) și câte unul pe unealtă (numele de scenă). Fila „Generările mele” arată întâi rulările în curs (cardurile cu stare, din istoricul podului), apoi elementele salvate, într-o grilă cu coloane de minimum 250 px.

Un element salvat: imaginea, clipul (cu comenzi, încărcare doar a metadatelor, redare în pagină) sau sunetul (cu comenzi) afișat în pagină; pentru alt tip, o legătură cu numele fișierului. Dedesubt: „<nume unealtă> · <data și ora locală>”, butonul de descărcare (titlu „Descarcă” EN „Download”, fișierul se salvează cu numele elementului) și, doar dacă elementul e al omului sau omul vede toate galeriile, butonul de ștergere (titlu „Șterge” EN „Delete”). Ștergerea cere confirmarea „Ștergi fișierul din galerie? Nu se mai poate recupera.” (EN „Delete this file from the gallery? It cannot be recovered.”) și apoi cheamă `DELETE` (secțiunea 5.2); la eroare notificare cu textul serverului.

Stări: *gol*: „Nimic aici deocamdată. Alege o unealtă și apasă Generează.” (EN „Nothing here yet. Pick an app and press Generate.”) urmat de legătura „Începe să creezi” (EN „Start creating”) către `#/image`; *încărcare*: grila rămâne goală până vine lista; *eroare*: caseta de stare gol conține mesajul serverului; *reîmprospătare*: lista se cere din nou la 15 secunde cât pagina e deschisă (o rulare terminată e copiată în câteva secunde). La alegerea unei galerii, lista se cere cu parametrul `g=<id galerie>`.

### 3.9 Synapse (doar echipă)

Synapse arată pentru o unealtă graful ei de noduri (un workflow ComfyUI) și îl lasă să fie modificat. Pe `#/synapse`: titlu „Synapse”, o grilă de carduri una pe unealtă (clasă `wf-card`, cu miniatura și nivelul), un card „+” spre `#/synapse/new` și lista „workflow-urile mele” cu numărul de noduri „<n> noduri” (EN „<n> nodes”). Pe `#/synapse/<id>`: butonul de întoarcere „Spark” (sau „Synapse” când vii din listă), graful (noduri legate prin fire; nodurile de încărcare și de salvare colorate diferit), adăugare, ștergere și legare de noduri, înlănțuirea workflow-ului unei unelte și salvarea ca „al meu” (păstrat în browser, sub `#/synapse/mine/<cheie>`). Titlul paginii unei unelte în Synapse: „<nume> · Synapse”. **Synapse nu rulează încă graful editat**: editarea și salvarea sunt doar locale (decizie curentă, vezi CRE-40). Graful fiecărei unelte se citește dintr-un fișier de workflow servit alături de studio, câte unul per unealtă (`workflows/<id>`); răspunsul `GET /api/studio/creatie/apps/<id>/workflow` este și el permis tuturor.

### 3.10 Pagina unui post de departament

Un post care deschide `/consola/studio/fani` vede titlul și firul paginii studioului echipei, o singură filă „Creație” (mod echipă, fără uneltele de schimb) și cadrul. Nu vede filele fanilor, aprobarea sau setările. Poate cere pornirea plăcii (3.7). Galeria lui este cea a departamentului. Un șef de departament sau un delegat vede în panoul plăcii butonul de pornire, cererile și (șeful) lista delegatului.

## 4. Date

Colecțiile magaziei sunt în [02 Magazia de date](02-magazie-date.md) și [../04-date.md](../04-date.md). Acest modul folosește o singură colecție, `creatie` (nr. 78 în catalogul din modul 02), care ține patru feluri de înregistrări, cu cheile `run:<id>`, `item:<id>`, `request:<id>` și `delegate:<id departament>`. Departamentele și posturile sunt cele din [06](06-structura-decizii.md), [12](12-oameni.md) și [13](13-departamente-echipa.md). Fișierele mari nu stau în magazie, ci în stocarea de fișiere (secțiunea 4.7).

### 4.1 Înregistrarea „run” (o rulare, `run:<id>`) **[G]**

Scrisă când podul acceptă o generare; actualizată la fiecare citire a rulării; nu se mai schimbă după ce a ieșit din starea „activ”, cu excepția marcajelor de salvare.

| Câmp | Tip | Obligatoriu | Sens | Exemplu |
|---|---|---|---|---|
| `id` | text | da | id-ul rulării dat de pod | `r1` |
| `who` | text | da | persoana, pentru pod (din ea se derivă cookie-ul de vizitator): proprietar `owner`; altfel `<rol>:<sub>` | `client:buyer-1` |
| `author` | text | da | cine a făcut-o, stabil între link-uri: `post:<id post>` pentru un post, altfel ca `who` | `post:47a.1.1.1` |
| `gallery` | text | da | galeria țintă (secțiunea 4.2) | `personal:client:buyer-1` |
| `tool` | text | da | id-ul uneltei | `effects` |
| `gpu_id` | text | da | placa pe care a rulat | `NVIDIA A40` |
| `pod_id` | text | da | podul pe care a rulat | `pod-1` |
| `started_at` | moment ISO | da | momentul în care serverul nostru a văzut rularea acceptată | `2026-12-06T10:00:00Z` |
| `state` | `activ`, `reusit`, `esuat` | da | starea | `activ` |
| `finished_at` | moment sau gol | da | când s-a terminat (din pod, altfel momentul citirii) | `2026-12-06T10:05:00Z` |
| `seconds` | număr sau gol | da | timpul de GPU măsurat de pod | `40` |
| `total` | număr sau gol | da | de la apăsare la rezultat, cu încărcare și coadă, în secunde | `300` |
| `warm` | da/nu | da | aceeași unealtă a mai terminat cu succes pe acest pod (modelele sunt încărcate) | `false` |
| `price_per_hour` | număr | da | prețul plăcii pe oră în momentul rulării | `0.86` |
| `outputs` | listă de {`file`, `type`, `name`} | da | fișierele rezultate (goală cât timp rulează și la eșec) | un fișier `out.png`, tip `image`, nume `out` |
| `saved_at` | moment sau gol | da | când a fost copiată în galerie; la eșec sau când nu are ce salva se pune momentul terminării | gol |
| `save_fails` | număr întreg | da | încercări de copiere eșuate | `0` |
| `save_error` | text sau gol | da | ultima eroare, tăiată la 200 de caractere | „prea mare” |

### 4.2 Înregistrarea „item” (un element al galeriei, `item:<id>`) **[G]**

| Câmp | Tip | Obligatoriu | Sens | Exemplu |
|---|---|---|---|---|
| `id` | text | da | `<id rulare>~<fișier>`, cu orice caracter în afară de litere, cifre, `_`, `.`, `~`, `-` înlocuit cu `_` | `r1~out.png` |
| `run_id` | text | da | rularea | `r1` |
| `gallery` | text | da | galeria | `dept:dep-63` |
| `author` | text | da | autorul (ca la rulare) | `post:47a.1.1.1` |
| `tool` | text | da | unealta | `effects` |
| `name` | text | da | numele afișat (numele din pod, altfel numele fișierului) | `out` |
| `kind` | `image`, `video`, `audio`, `other` | da | `image` dacă tipul sau formatul conține „image”, altfel `video`, altfel `audio`, altfel `other` | `image` |
| `mime` | text | da | formatul real al fișierului primit | `image/png` |
| `bytes` | număr | da | mărimea | `3` |
| `blob_key` | text | da | cheia în stocare (4.7) | `creatie/personal_client_buyer-1/r1/out.png` |
| `created_at` | moment | da | când a fost salvat | momentul salvării |

Identificatorul galeriei (`gallery`): `personal:<who>` pentru un fan (de exemplu `personal:client:buyer-1`); `dept:<id departament>`; `marketing`; `organizare` (proprietar, organizator și posturile fără departament). Numele pentru oameni: „Organizare”, „Marketing”, numele departamentului (sau „Departament” dacă nu mai există), „Galeria mea” pentru personale.

### 4.3 Înregistrările „request” și „delegate” **[G]**

Cererea de pornire (`request:<id>`):

| Câmp | Tip | Obligatoriu | Sens | Exemplu |
|---|---|---|---|---|
| `id` | text | da | momentul în milisecunde în baza 36, liniuță, 5 caractere aleatorii | `mf3k2a1-x7q2z` |
| `by` | text | da | autorul care cere (`author`) | `post:47a.1.1.1` |
| `by_label` | text | da | eticheta lui (titlul postului, „Marketing”, sau „Echipă” dacă lipsește) | „Barman” |
| `department_id` | text sau gol | da | departamentul lui (gol pentru marketing și posturile fără departament) | `dep-63` |
| `tool` | text sau gol | da | unealta deschisă când a cerut, doar dacă are forma `a-z0-9-` până la 60 de caractere | `effects` |
| `created_at` | moment | da | când a cerut | n/a |
| `state` | `trimisa` sau `pornita` | da | `trimisa` până pornește placa | `trimisa` |
| `done_at` | moment sau gol | da | când s-a închis | gol |

Delegatul (`delegate:<id departament>`): câmpurile `department_id`, `post_id` (postul ales, din același departament, altul decât șeful) și `at` (momentul alegerii). Un singur delegat pe departament; alegerea nouă îl înlocuiește.

### 4.4 Catalogul de unelte (118)

Catalogul vine dintr-un fișier de catalog, copiat din studioul de pe pod (120 de înregistrări: cele 118 reale și două de test, `smoke` și `smoke-invert`, care nu au nume de scenă și nu trebuie să apară nicăieri pentru oameni). Fiecare înregistrare are: `id`, `name` (numele englezesc al studioului), `section` (`image`, `video`, `audio` sau `utility`), `summary` (descriere în engleză), `status`, `pack`, `runnable`, `inputs` (lista câmpurilor formularului, fiecare cu `id`, `type`, `label`, uneori `required`, `default`, `min`, `max`, `step`, `options`, `help`, `limits`), `presets`, `outputs` (tipul rezultatului) și `models` (modelele necesare, cu mărime și licență; folosite doar de panoul de modele, opțional). Catalogul nostru **decorează** fiecare unealtă reală cu patru câmpuri: `cd_name` (numele de scenă), `cd_tier` (0 până la 3), `cd_rank` (rangul de sortare) și `cd_cat` (categoria: `image`, `video`, `audio`, `utility`). Descrierile în română vin dintr-un tabel separat (cheie: id-ul uneltei) și se folosesc în căutarea QM pentru cei cu limba RO și în QM din consolă.

Niveluri (`cd_tier`): 0 = top 12 (lista „cele mai bune”), 1 = recomandate (20), 2 = utilitare (13), 3 = restul (73). Rang: nivel × 1000 plus poziția în lista nivelului (0..), iar pentru nivelul 3 exact nivel × 1000 + 500 (toate cele din nivelul 3 au același rang; ordinea lor între ele este cea din catalog). Categoria: `utility` dacă id-ul e în lista utilitară sau secțiunea e `utility`; altfel secțiunea. Rezultă 63 de unelte `image`, 40 `video`, 2 `audio`, 13 `utility`. Cele patru unelte de schimb: `face-swap` („Face Off”), `character-swap` („Understudy”), `outfit-swap` („Wardrobe”), `recast` („Body Double”).

Tabelul complet, în ordinea de rang (top 12 întâi, apoi recomandate, utilitare, restul; între cele din „altele” ordinea din catalog). Coloana „Intrări” enumeră câmpurile formularului în afară de cele comune (`steps`, `seed`, `details`), în forma `id:tip`, cu `*` la cele obligatorii; tipurile sunt `image`, `video`, `audio`, `text`, `textarea`, `select`, `slider`, `toggle`, `number`. Toate unealtele au și câmpul comun `seed` (tip `seed`, implicit -1 = aleator), iar cele mai multe `steps` (glisor) și `details` (text lung, „Extra direction”). Numele de scenă sunt în engleză și rămân așa și în RO (descrierea e cea în română).

| Nr | id | Nume de scenă | Categorie | Nivel | Intrări (id:tip, * = obligatoriu) | Ieșire | Descriere în română (verbatim) |
|---|---|---|---|---|---|---|---|
| 1 | `speak` | Mic Drop | video | top 12 | image:image*, line:textarea*, voice:select, scene:textarea, duration:slider, enhance:toggle, aspect:select | video | O poză îți rostește replica cu voce tare: LTX-2.5 face vocea, sincronizarea buzelor și mișcarea dintr-o singură trecere, fără model TTS. |
| 2 | `rap-video` | Headliner | video | top 12 | image:image*, duration:slider, enhance:toggle, aspect:select | video | Un videoclip rap cu tine: unghi de jos, lumini de scenă, fum, un beat. |
| 3 | `idol` | Spotlight | video | top 12 | image:image*, duration:slider, enhance:toggle, aspect:select | video | Momentul tău de idol K-pop: reflectoare, vânt, confetti, o ipostază. |
| 4 | `effects` | Pyro | video | top 12 | image:image*, effect:select, subject:textarea*, strength:slider, aspect:select, frames:select | video | Transformă o poză într-un clip cu efect de 5 secunde: 24 de LoRA-uri open de efecte, de la Cakeify și presa hidraulică la ploaie de bani și orbită de 360° (Wan 2.1 image-to-video). |
| 5 | `talking` | Lip Sync | video | top 12 | portrait:image*, audio:audio*, prompt:textarea*, negative:textarea, start:number, duration:slider, enhance:toggle | video | Un portret vorbește sau cântă pe audioul tău, cu LTX-2.5 audio-to-video, în două etape. |
| 6 | `video` | Encore | video | top 12 | image:image*, prompt:textarea*, duration:slider, enhance:toggle, aspect:select | video | Transformă o imagine statică într-un cadru cu sunet sincronizat, în două etape cu LTX-2.5. |
| 7 | `billboard` | Skyline | image | top 12 | image:image*, where:select | image | Poza ta pe un panou uriaș luminat, deasupra unei străzi din oraș. |
| 8 | `cinema-video` | Big Screen | video | top 12 | prompt:textarea*, moves:select, tempo:select, genre:select, era:select, camera:select, lens:select, focal:select, aperture:select, lighting:select, palette:select, aspect:select, duration:slider, enhance:toggle | video, image | Cadru de film, în mișcare: același look de film ca la imagine, plus până la trei mișcări de cameră, un tempo și sunet, pe LTX-2.5. |
| 9 | `bullet-time-splash` | Freeze Frame | video | top 12 | image:image*, subject:text*, strength:slider, aspect:select, frames:select | video | Apa explodează și îngheață în jurul subiectului, apoi camera se rotește printre picăturile suspendate. |
| 10 | `volcano-ad` | Eruption | video | top 12 | image:image*, aspect:select, duration:slider, strength:slider | video | Fundalul devine un vulcan în erupție, în spatele produsului tău. |
| 11 | `music` | Soundcheck | audio | top 12 | style:textarea*, lyrics:textarea, seconds:slider | audio | O piesă întreagă dintr-o descriere a stilului și, opțional, versuri, cu MiniMax Music 3. |
| 12 | `mural` | Wall of Fame | image | top 12 | image:image* | image | Tu, pictat de mână pe o pictură murală mare, în stradă. |
| 13 | `dub` | Lingo | video | recomandată | clip:video*, prompt:textarea*, negative:textarea, size:select, strength:slider | video | Persoana din clip spune alte cuvinte, în orice limbă: voce nouă și mișcare nouă a buzelor, după textul tău (DubIt IC-LoRA). |
| 14 | `h3-video` | Sound On | video | recomandată | prompt:textarea*, aspect:select, duration:slider | video | Un clip cu sunet propriu, dintr-un prompt, pe MiniMax H3: vorbirea dintre ghilimele, efectele sonore și muzica ies din același model. |
| 15 | `h3-photo` | Unmute | video | recomandată | image:image*, prompt:textarea*, duration:slider | video | Transformă o poză într-un clip cu sunet propriu, pe MiniMax H3; clipul păstrează formatul pozei. |
| 16 | `motion-transfer` | Mosh | video | recomandată | character:image*, motion:video*, character_prompt:textarea, action_prompt:textarea | video, video | Animă imaginea unui personaj cu mișcarea dintr-un clip de referință, cu Wan Animate 2. |
| 17 | `transitions` | Crossfade | video | recomandată | first:image*, last:image*, prompt:textarea, strength:slider, duration:slider | video | Transformă primul cadru în ultimul cu un LoRA de tranziție pe LTX-2.5. |
| 18 | `morph` | Shapeshift | video | recomandată | image:image*, effect:select, aspect:select, duration:slider, strength:slider | video | Cincisprezece transformări care păstrează fața: FLUX 3 Klein redesenează poza (statuie, mireasă, desen animat, clone…) și LTX-2.5 transformă poza în ea. |
| 19 | `video-t2v` | Script to Screen | video | recomandată | prompt:textarea*, duration:slider, enhance:toggle, aspect:select | video | Un cadru cu sunet sincronizat dintr-un prompt, în două etape cu LTX-2.5. |
| 20 | `bullet-time-scene` | Time Freeze | video | recomandată | image:image*, subject:text*, strength:slider, aspect:select, frames:select | video | Îngheață momentul și rotește camera în jurul subiectului, în propria lui scenă (Wan 2.1 + Bullet Time LoRA). |
| 21 | `cinema-studio` | Director's Cut | image | recomandată | prompt:textarea*, genre:select, era:select, camera:select, lens:select, focal:select, aperture:select, lighting:select, palette:select, aspect:select, resolution:select | image | Alege genul, epoca, camera, obiectivul, distanța focală, diafragma, lumina și paleta de culori; toate intră în prompt. |
| 22 | `create-image` | Blank Canvas | image | recomandată | prompt:textarea*, expand:toggle, look:select, aspect:select, resolution:select | image | Imagine din text cu FLUX 3 Image Klein: format, de la 1K la 2K, aspect fotografic și un upsampler 9B care îți poate dezvolta promptul. |
| 23 | `edit-text` | Rewrite | image | recomandată | image:image*, old:text*, new:text* | image | Înlocuiește textul scris într-o imagine și păstrează fontul și perspectiva. |
| 24 | `figure-3d` | Collector's Edition | image | recomandată | image:image* | image | Poza ta ca figurină de colecție, în ambalaj blister, pe un raft. |
| 25 | `glitter-sticker` | Sparkle | image | recomandată | image:image* | image | Tu, ca sticker lucios cu sclipici și contur alb decupat. |
| 26 | `meme` | Meme Machine | image | recomandată | scene:textarea*, top:text*, bottom:text*, aspect:select, resolution:select | image | Un meme dintr-o scenă și două texte (FLUX 3 Klein). |
| 27 | `photodump` | Photo Dump | image | recomandată | photo:image*, aesthetic:select | image | Patru poze cu tine dintr-o singură poză, în patru scene dintr-o estetică, ca un photodump de feed, dintr-o singură rulare (FLUX 3 Image Klein). |
| 28 | `mascot` | Mascot | image | recomandată | image:image*, animal:select | image | Tu, în costum de mascotă a unui club de fotbal, pe teren. |
| 29 | `graffiti-ad` | Tag | image | recomandată | image:image* | image | Produsul tău ca graffiti cu spray pe un zid de cărămidă. |
| 30 | `giant-product` | Monument | image | recomandată | image:image*, time:select | image | Produsul tău ca monument uriaș deasupra orașului, cu oameni minusculi la bază. |
| 31 | `product-shot` | Showcase | image | recomandată | product:image*, scene:select | image | Transformă o poză simplă a unui produs într-o fotografie de produs stilizată: piedestal, stropi, plajă și altele. |
| 32 | `headshot` | Press Kit | image | recomandată | image:image*, backdrop:select, outfit:select | image | O poză profesională de studio dintr-un singur selfie: fundalul și ținuta le alegi tu. |
| 33 | `edit` | Retouch | utility | utilitar | image:image*, instruction:textarea* | image | Descrie o schimbare și FLUX 3 Image Klein o aplică pe poza ta. |
| 34 | `remove-bg` | Cutout | utility | utilitar | image:image* | image | Decupează subiectul cu BiRefNet și îți dă un PNG cu fundal transparent. |
| 35 | `upscale` | Bass Boost | utility | utilitar | image:image*, scale:select | image | SeedVR2 reface detaliile și mărește de 2× sau 4×. |
| 36 | `upscale-video` | Hi-Fi | utility | utilitar | clip:video* | video | SeedVR2 restaurează un clip și îi dublează rezoluția. |
| 37 | `reframe` | Vertical | utility | utilitar | clip:video*, aspect:select, prompt:textarea, negative:textarea, strength:slider | video | Schimbă formatul unui clip pictând ce se află dincolo de cadru, în două etape (In-Outpainting IC-LoRA de la Lightricks). |
| 38 | `expand-image` | Wide Shot | utility | utilitar | image:image*, direction:select | image | Extinde o poză dincolo de margini: FLUX 3 Image Klein desenează doar marginea nouă, așa că originalul rămâne cum era. |
| 39 | `inpaint` | Patch | utility | utilitar | image:image*, mask:image*, instruction:textarea* | image | Pictează peste partea din poză pe care vrei s-o schimbi și descrie schimbarea; FLUX 3 Image Klein redesenează doar ce ai pictat. |
| 40 | `video-remove-bg` | Green Room | utility | utilitar | clip:video*, background:select, seconds:slider | video, video | Decupează subiectul din fiecare cadru al clipului cu BiRefNet: clipul pe o culoare uniformă, cu sunetul lui, plus masca pentru compoziție. |
| 41 | `smooth` | Slow Mo | utility | utilitar | clip:video*, factor:select, mode:select | video | Adaugă cadre intermediare cu FILM: mișcare mai fluidă la aceeași durată sau încetinitor adevărat. |
| 42 | `skin-enhancer` | Glow | utility | utilitar | image:image* | image | Retuș ca la o revistă de beauty: ten uniform, porii naturali rămân, fără netezire de plastic. |
| 43 | `vfx-clean-plate` | Empty Stage | utility | utilitar | clip:video*, prompt:textarea*, negative:textarea, strength:slider, size:select | video | Scoate oamenii și subiectele în mișcare din cadru și reface fundalul. |
| 44 | `depth-map` | Depth | utility | utilitar | image:image*, map:select, detail:slider | image | O hartă de adâncime (sau o hartă de normale) pentru orice poză, din geometria estimată de MoGe-2. |
| 45 | `sdr-hdr` | HDR | utility | utilitar | clip:video*, size:select, exposure:slider, strength:slider | video, video | Transformă un clip SDR într-un master HDR HLG pe 10 biți cu IC-LoRA SDR-to-HDR de la Lightricks; primești și o previzualizare cu tone mapping. |
| 46 | `render-3d` | Toon Up | image | altele | image:image* | image | O randare 3D stilizată a pozei tale: materiale ca de plastilină, lumină de studio blândă. |
| 47 | `cafe-60s` | Diner '64 | image | altele | image:image* | image | Tu, într-o cafenea din anii '60: haine de epocă, tejghea cromată, granulație de film. |
| 48 | `ai-influencer` | New Face | image | altele | kind:select, gender:select, age:select, origin:select, skin:select, build:select, stature:select, proportions:select, hair:select, haircolor:select, head:select, neck:select, eyes:select, eyecolor:select, feature:select, facialhair:select, trait:select, style:select, accessory:select, scene:select, aspect:select, resolution:select | image | Construiește un influencer inventat, trăsătură cu trăsătură: tip, corp, păr, față, stil și decor (FLUX 3 Klein). |
| 49 | `ai-influencer-photo` | Main Character | image | altele | image:image*, hair:select, haircolor:select, build:select, facialhair:select, feature:select, trait:select, style:select, accessory:select, scene:select | image | Chiar fața ta, ca influencer: schimbi părul, stilul, accesoriile și scena, fața rămâne (FLUX 3 Klein, o singură referință). |
| 50 | `angles` | Side Stage | image | altele | image:image*, move:select | image | Aceeași scenă din altă poziție a camerei: deplasare, rotire, privire de sus (LoRA Multiple Angles pe Qwen-Image-Edit). |
| 51 | `breakdown` | Teardown | image | altele | image:image* | image | Subiectul pozei tale, desfăcut în componente etichetate, în stil knolling. |
| 52 | `brick-toy` | Brick Build | image | altele | image:image* | image | Subiectul pozei tale, reconstruit din cărămizi de plastic care se îmbină. |
| 53 | `burning-sunset` | Golden Hour | image | altele | image:image* | image | Scena ta sub un cer de apus în flăcări. |
| 54 | `character-3` | Triple Take | image | altele | photo1:image*, photo2:image*, photo3:image*, scene:textarea*, aspect:select, resolution:select | image | Persoana din trei poze de-ale tale într-o scenă nouă: cu mai multe unghiuri ale aceleiași fețe, asemănarea e mai fidelă (FLUX 3 Image Klein). |
| 55 | `character-swap` | Understudy | image | altele | image:image*, image2:image* | image | Înlocuiește persoana dintr-o scenă cu persoana dintr-o a doua poză. |
| 56 | `color-grade` | Grade A | image | altele | image:image*, look:select | image | Șase tonuri de culoare pentru o poză: teal și portocaliu, film vintage, noir, pastel, alb-negru, ora de aur. |
| 57 | `comic-book` | Comic Strip | image | altele | image:image* | image | Poza ta ca planșă de bandă desenată: linii de tuș, halftone, o casetă de text. |
| 58 | `commercial-faces` | Campaign Face | image | altele | image:image*, use:select | image | Portrete de campanie cu tine: skincare, corporate, sport sau editorial. |
| 59 | `character` | Same Star | image | altele | reference:image*, scene:textarea* | image | Pune persoana din poza de referință într-o scenă nouă și îi păstrează înfățișarea (FLUX 3 Image Klein). |
| 60 | `face-swap` | Face Off | image | altele | image:image*, image2:image* | image | Pune fața dintr-o a doua poză peste prima; doar pentru fețe care îți aparțin sau pe care ai voie să le folosești. |
| 61 | `fashion-factory` | Lookbook | image | altele | image:image*, image2:image*, scene:select | image | O poză de catalog de modă cu tine purtând o haină dintr-o a doua poză. |
| 62 | `fridge-ad` | Cooler | image | altele | image:image* | image | Produsul tău într-un frigider de expunere luminat, cu condens pe sticlă. |
| 63 | `game-styles` | Player One | image | altele | image:image*, style:select | image | Tu, ca personaj în 12 tipuri de jocuri video, de la pixel art pe 16 biți la lumi voxel. |
| 64 | `giallo` | Midnight Movie | image | altele | image:image* | image | Un cadru dintr-un film giallo italian din anii '70: lumini roșii și albastre, umbre adânci, fără sânge. |
| 65 | `image-effects` | FX Rack | image | altele | image:image*, effect:select | image | Zece efecte pentru o poză: glitch, dublă expunere, neon, schiță, acuarelă și altele. |
| 66 | `j-magazine` | Tokyo Cover | image | altele | image:image* | image | Tu, pe coperta unei reviste de modă japoneze. |
| 67 | `j-poster` | Tokyo Poster | image | altele | image:image* | image | Un afiș grafic în stil japonez cu tine. |
| 68 | `japanese-show` | Tokyo TV | image | altele | image:image* | image | Tu, într-un show TV japonez retro, pe un ecran cu 4 panouri. |
| 69 | `macro-product` | Close Up | image | altele | image:image* | image | O fotografie macro cu un detaliu al produsului tău: textura, muchiile și eticheta umplu cadrul. |
| 70 | `macro-scene` | Tiny World | image | altele | image:image*, setting:select | image | Un prim-plan macro extrem al produsului tău într-un decor natural: piatră, frunze, nisip sau gheață. |
| 71 | `micro-beasts` | Little Crowd | image | altele | image:image*, animals:select | image | Tu, înconjurat de animăluțe mici și drăguțe. |
| 72 | `moodboard` | Moodboard | image | altele | style1:image*, style2:image*, style3:image*, prompt:textarea*, aspect:select, resolution:select | image | Orice descrii, în stilul comun a trei imagini de referință: paletă, lumină, textură și atmosferă, ca un moodboard (FLUX 3 Image Klein). |
| 73 | `outfit-shot` | Runway | image | altele | image:image*, image2:image*, pose:select | image | O poză de modă în studio, cu haina din poza ta purtată de un model. |
| 74 | `outfit-swap` | Wardrobe | image | altele | image:image*, image2:image* | image | Poartă toată ținuta persoanei dintr-o altă poză. |
| 75 | `outfit-vending` | Merch Machine | image | altele | image:image* | image | Hainele pe care le porți, expuse piesă cu piesă într-un automat luminat. |
| 76 | `packshot` | Hero Shot | image | altele | image:image*, backdrop:select | image | Cadrul final al unei reclame: produsul tău centrat pe un gradient curat, cu loc pentru un slogan. |
| 77 | `paint-app` | Paintbrush '95 | image | altele | image:image* | image | Poza ta redesenată într-un program de desen din anii '90. |
| 78 | `pixel-game` | 16-Bit | image | altele | image:image* | image | Scena ta redesenată în pixel art pe 16 biți, cu HUD de joc. |
| 79 | `plushie` | Plush | image | altele | image:image* | image | Subiectul pozei tale, refăcut ca jucărie moale de pluș. |
| 80 | `poster` | Gig Poster | image | altele | image:image*, headline:text* | image | Transformă o poză de produs într-un afiș publicitar tipărit, cu titlul tău (FLUX 3 Image Klein). |
| 81 | `relight` | Light Rig | image | altele | image:image*, light:select, direction:select, quality:select, brightness:select, color:select | image | Schimbă lumina dintr-o poză cu o setare gata făcută sau cu direcția, moliciunea, intensitatea și culoarea alese de tine, fără să atingă scena. |
| 82 | `renaissance` | Old Master | image | altele | image:image* | image | Tu, ca pictură în ulei renascentistă, într-o ramă aurită de muzeu. |
| 83 | `shots` | Coverage | image | altele | image:image*, shot:select | image | Nouă încadrări ale aceleiași imagini: larg, prim-plan, de sus, de jos și rotiri. |
| 84 | `sketch-to-real` | Ink to Life | image | altele | image:image* | image | Transformă o schiță într-o poză fotorealistă a aceleiași scene. |
| 85 | `style-reference` | Copycat | image | altele | style:image*, prompt:textarea*, enhance:toggle, aspect:select, megapixels:slider | image | Pictează orice descrii în stilul unei imagini de referință (Krea 2 Turbo cu un LoRA de referință de stil). |
| 86 | `style-snap` | Fit Check | image | altele | image:image*, style:select | image | Tu, într-o ținută complet nouă: streetwear, business, gală, athleisure, anii '70 sau monocrom. |
| 87 | `styles` | Art School | image | altele | prompt:textarea*, style:select, strength:slider, enhance:toggle, aspect:select, megapixels:slider | image | Imagine din text într-unul dintre cele nouă stiluri oficiale Krea: acuarelă, tuș, anime retro, tarot și altele. |
| 88 | `ugc-shot` | Hands On | image | altele | image:image*, where:select | image | O poză lejeră, făcută cu telefonul, cu o mână care ține produsul tău, ca o postare pe social media. |
| 89 | `victory-card` | Ace | image | altele | image:image* | image | Fața ta pe o carte de joc, într-o mână câștigătoare la poker. |
| 90 | `try-on` | Fitting Room | image | altele | image:image*, image2:image* | image | Probează o haină pe poza ta: aceeași postură, același fundal, haine noi. |
| 91 | `whats-next` | Next Scene | image | altele | image:image*, next:select | image | Următorul cadru al scenei tale: 8 continuări cinematice (LoRA next-scene pe Qwen-Image-Edit). |
| 92 | `z-image` | Quick Sketch | image | altele | prompt:textarea*, width:select, height:select | image | Imagine din text rapidă cu Z-Image Turbo, 8 pași; cu el face laboratorul pozele de referință. |
| 93 | `zooms` | Push In | image | altele | image:image*, zoom:select | image | Niveluri de zoom pe aceeași imagine, de la plan larg la prim-plan extrem. |
| 94 | `moss-image` | Blueprint | image | altele | prompt:textarea*, rewrite:toggle, width:select, height:select | image | Imagine din text cu MOSS-Image (Apache-2.0); acceptă și un JSON de layout care așază fiecare text și obiect în caseta lui. |
| 95 | `asmr-host` | Whisper Room | video | altele | image:image*, duration:slider, enhance:toggle, aspect:select | video | Tu, gazda unui studio ASMR, cu un microfon mare și instalații de lumini. |
| 96 | `asmr-product` | Tap Tap | video | altele | image:image*, duration:slider, enhance:toggle, aspect:select | video | Produsul tău într-un clip ASMR: ciocănit, zgâriat, fără muzică. |
| 97 | `asmr-whisper` | Hush | video | altele | image:image*, duration:slider, enhance:toggle, aspect:select | video | Tu, șoptind și ciocănind ușor într-un clip ASMR clasic. |
| 98 | `behind-the-scenes` | Backstage | video | altele | image:image*, duration:slider, enhance:toggle, aspect:select | video | Camera se retrage din poza ta și dezvăluie platoul de filmare din jur. |
| 99 | `bullet-time-white` | White Room | video | altele | image:image*, subject:text*, strength:slider, aspect:select, frames:select | video | Surprinde subiectul în plin salt pe un fundal alb de studio, apoi îngheață timpul și rotește camera în jurul lui. |
| 100 | `camera-copy` | Copy Cam | video | altele | image:image*, clip:video*, prompt:textarea*, negative:textarea, hold:slider, strength:slider, size:select | video | Copiază mișcarea camerei din orice clip de referință pe imaginea ta: apropieri, panoramări, orbite, macara. |
| 101 | `camera-moves` | Camera Op | video | altele | image:image*, prompt:textarea*, camera:select, speed:slider, width:select, height:select, frames:select | video | Îți animă imaginea cu o mișcare de cameră precisă: panoramări, zoomuri și rotiri, la viteza aleasă de tine (Wan 2.2 Fun Camera). |
| 102 | `chameleon` | Color Thief | video | altele | image:image*, colors:text*, aspect:select, duration:slider, strength:slider | video | Pe produsul tău apare un cameleon în culorile lui; produsul rămâne neschimbat. |
| 103 | `cloud-surf` | Cloud Nine | video | altele | image:image*, aspect:select, duration:slider, strength:slider | video | Tu, făcând surf pe nori roz la apus, cu aceeași față. |
| 104 | `vfx-day-to-night` | After Dark | video | altele | clip:video*, prompt:textarea*, negative:textarea, strength:slider, size:select | video | Transformă un cadru de zi într-o versiune de noapte credibilă a aceluiași cadru. |
| 105 | `extend-video` | Extended Mix | video | altele | clip:video*, prompt:textarea*, duration:slider | video | Continuă un clip de la ultimul cadru cu MiniMax H3, cu tot cu sunet, și lipește partea nouă după el. |
| 106 | `genjutsu` | Storyboard | video | altele | sheet:image*, prompt:textarea*, negative:textarea, duration:slider, size:select, strength:slider | video | Compune un clip dintr-o singură planșă de referință: oameni, obiecte, haine sau un loc așezate unul lângă altul și numite în prompt după poziție (Ingredients IC-LoRA). |
| 107 | `kick-ad` | Knockout | video | altele | image:image*, duration:slider, enhance:toggle, aspect:select | video | Cutii gri simple alunecă spre produsul tău și sunt aruncate din cadru, iar el stă neclintit. |
| 108 | `magic-button` | Magic Touch | video | altele | image:image*, duration:slider, enhance:toggle, aspect:select | video | Un buton strălucitor transformă în magie scena din jurul produsului tău. |
| 109 | `melting-doodle` | Meltdown | video | altele | image:image*, duration:slider, enhance:toggle, aspect:select | video | Pe poza ta apar desene animate care se topesc și se scurg pe cadru. |
| 110 | `mixed-media` | Remix | video | altele | clip:video*, style:select, negative:textarea, size:select, strength:slider | video | Restilizează un clip într-unul din 16 stiluri: FLUX 3 Klein redesenează primul cadru în stilul ales, iar contururile clipului îi păstrează structura (Union Control IC-LoRA). |
| 111 | `mukbang` | Snack Cam | video | altele | image:image*, duration:slider, enhance:toggle, aspect:select | video | Tu, la o masă plină de mâncare, mâncând în fața camerei. |
| 112 | `reshoot` | Second Take | video | altele | clip:video*, azimuth:slider, elevation:slider, distance:slider, duration:slider, prompt:textarea | video, video | Mută camera într-un unghi nou pe un clip existent (MiniMax H3 + MoGe + CrossView). |
| 113 | `recast` | Body Double | video | altele | clip:video*, character:image*, prompt:textarea*, target:text, mode:select, fast:toggle, width:select, height:select | video | Pune personajul tău în clip în locul persoanei de acolo și îi păstrează mișcările (SCAIL-2 cu urmărire SAM 3.1). |
| 114 | `roller-coaster` | Thrill Ride | video | altele | image:image*, aspect:select, duration:slider, strength:slider | video | Tu, în montagne russe: poza devine o cursă, cu aceeași față. |
| 115 | `storm-creature` | Thunder | video | altele | image:image*, duration:slider, enhance:toggle, aspect:select | video | Un uriaș din nori de furtună și fulgere se ridică în spatele scenei tale. |
| 116 | `truck-ad` | Tour Bus | video | altele | image:image*, duration:slider, enhance:toggle, aspect:select | video | Un camion de livrări de jucărie, cu produsul tău imprimat pe lateral, vine și parchează lângă el. |
| 117 | `vfx-water` | Flood | video | altele | clip:video*, prompt:textarea*, negative:textarea, strength:slider, size:select | video | Adaugă apă simulată într-un cadru, după geometria scenei. |
| 118 | `sfx` | Foley | audio | altele | description:textarea*, category:select, seconds:slider, reprompt:toggle | audio | Fundaluri muzicale, instrumente, ambianțe și sunete scurte cu Stable Audio 3. |

Cele 118 nume de scenă sunt toate diferite (un test numără 118 nume unice). Fiecare unealtă din tabel trebuie să existe în catalogul decorat, cu `cd_name`, `cd_tier`, `cd_rank` și `cd_cat` exact ca în tabel.

### 4.5 Placa video și podul

Lista plăcilor (`gpus`) și starea podului (`pod`) vin de la RunPod; nu se păstrează în magazie.

| Câmp | Tip | Sens | Exemplu |
|---|---|---|---|
| `id` (placă) | text | id-ul RunPod | `NVIDIA RTX A6000` |
| `name` | text | id fără prefixul „NVIDIA ” și fără „GeForce ” | `RTX A6000` |
| `memory` | număr | GB | `48` |
| `price` | număr | preț „secure” pe oră, dolari | `0.69` |
| `availability` | `HIGH`, `MEDIUM`, `LOW` | cât de liberă e | `LOW` |
| pod: `id`, `gpu_id`, `gpu_name`, `status`, `price_per_hour`, `since` | | `status` este `starting`, `ready` sau `stopping`; `since` este momentul pornirii raportat de RunPod, altfel momentul creării, altfel începutul epocii (1970) | `pod-1`, `ready`, `0.69` |

### 4.6 Răspunsul `GET /api/studio/creatie/pod` (câmpuri)

Cu galeria activă (cazul aplicației), răspunsul are: `pod` (sau nul), `gpus` (lista plăcilor, doar dacă nu există pod și omul poate porni sau cere), `can_manage` (omul poate porni și opri), `can_request`, `can_generate` (omul are galerie), `stops_at` (moment sau nul), `holds` (`activ`, `salvare` sau nul), `active_runs` (număr), `cost_so_far` (dolari, două zecimale), `not_saved` (doar pentru cine vede toate galeriile: lista {`id`, `tool`, `error`} a rulărilor reușite care au epuizat încercările), `requests` (doar pentru cine poate porni: lista {`id`, `by_label`, `tool`, `created_at`}), `my_request` (momentul cererii proprii deschise sau nul), `estimates` (lista estimărilor din 5.9, fiecare cu `gpu_id`, `minutes`, `cost`, `samples`, `warm`), `delegate` (doar pentru șeful unui departament: {`post_id`, `options`: listă de {`id`, `title`}}) și, doar dacă omul poate porni și cheia RunPod lipsește, `error` cu „Cheia RunPod nu e setată pe server.”. Numele de câmpuri ale răspunsurilor API din acest document sunt cele în litere mici cu liniuță jos; serverul și studioul le folosesc la fel în ambele părți (vezi precizarea 5 din 6.3).

Fără galerie (cazul în care serverul nu are legătura cu magazia, folosit de teste): răspunsul este doar {`can_manage`, `pod`, `gpus`}.

### 4.7 Stocarea fișierelor (bucket-ul `creatie`) **[G]**

Stocare privată (bucket), una din două implementări: online, Supabase Storage cu bucket-ul `creatie`; local, în teste și cu `SCENA_PERSIST=0`, memoria procesului, servită de `/api/studio/blob/<cheie>` cu adrese semnate. Reguli:

| Regulă | Valoare |
|---|---|
| Nume bucket | `creatie` (privat) |
| Creare | automat, la prima încărcare sau semnare (o cerere de creare; „există deja” sau „cerere greșită” înseamnă că există) |
| Mărime maximă pe fișier | 50 MB (50 × 1024 × 1024 octeți); peste ea, încărcarea eșuează cu „Fișierul are <n> MB, peste limita de 50 MB.” (n = octeții împărțiți la 1 048 576, rotunjit în sus) |
| Formate admise | `image/png`, `image/jpeg`, `image/webp`, `image/gif`, `video/mp4`, `video/webm`, `video/quicktime`, `audio/mpeg`, `audio/mp4`, `audio/wav`, `audio/x-wav`, `audio/ogg`, `audio/flac`, `audio/webm` |
| Cheie | `creatie/<galerie>/<id rulare>/<fișier>`, fiecare parte cu orice caracter în afară de litere, cifre, `_`, `.`, `-` înlocuit cu `_` (exemplu: galeria `dept:a b`, rularea `r/1`, fișierul `a.png` dau `creatie/dept_a_b/r_1/a.png`) |
| Scriere | de la server (podul către funcția noastră către stocare), cu înlocuire dacă cheia există; limita de 4,5 MB a cererilor către funcții nu se aplică, dar durata maximă a funcției este 300 de secunde |
| Citire | adresă semnată cu valabilitate 600 de secunde, dată printr-o redirecționare 302 (5.2) |
| Ștergere | la ștergerea elementului, fișierul se șterge din stocare întâi, apoi înregistrarea |

Nu se ține niciun alt fișier în bucket. Cheia de serviciu a stocării (`SUPABASE_SERVICE_ROLE_KEY`) rămâne doar pe server. Bucket-ul `studio` (clipurile fanilor, modul 28) este altul și are alte reguli (40 MB, doar `video/mp4` și `video/webm`).

### 4.8 Variabile de mediu (doar numele)

| Nume | Folosit pentru |
|---|---|
| `RUNPOD_API_KEY` | cheia RunPod; fără ea nu se cere nimic de la RunPod, iar podul apare ca inexistent |
| `CREATIE_POD_KEY` | parola podului (ajunge în pod ca `FREEFIELD_PASSCODE`; din ea se derivă cookie-urile) |
| `CREATIE_VOLUME_ID` | volumul global RunPod cu modelele (cu valoare implicită în configurare; se montează la `/workspace/freefield/models`) |
| `CREATIE_DATA_CENTER` | doar cu volum de rețea: centrul de date unde trebuie să pornească orice pod; îl fixează și lista plăcilor |
| `HF_TOKEN` | pentru modelele care cer cont Hugging Face; se transmite podului dacă există |
| `CRON_SECRET` | secretul cronului (5.11); fără el, ruta cronului răspunde 503 |
| `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY` | stocarea online |
| `SCENA_PERSIST` | `0` forțează stocarea în memorie |
| `SCENA_SESSION_SECRET` | semnarea adreselor de fișier din memorie (cel puțin 16 caractere; altfel o valoare aleatoare per proces) |
| `ANTHROPIC_API_KEY` | modelul căutării QM; fără el răspunde căutarea de cuvinte |
| pe pod: `FREEFIELD_PASSCODE`, `FREEFIELD_PACKS` (valoarea `all`), `HF_TOKEN` | transmise podului la pornire |

### 4.9 Datele demo exacte (ce folosesc testele, peste setul comun din [04](04-start-reset.md))

Setul comun de oameni, departamente și posturi este cel din modulul 04 (secțiunea 4); testele acestui modul se bazează pe o lume de test cu: un departament cu un **șef** (postul de nivel „șef departament” al unui departament care are cel puțin 6 posturi de execuție și al cărui director de direcție există), **posturile de execuție** ale aceluiași departament (`own`, cel puțin 6), **posturile de execuție ale altor departamente** (`other`), un șef de echipă și un director de direcție. Din aceste posturi se citesc: id-ul postului (`post:<id>`), id-ul departamentului și titlul.

Alte valori fixe ale testelor:

| Dată | Valoare |
|---|---|
| Momentul zero al testelor de domeniu și de galerie | 2026-12-06 la 10:00:00 UTC; „peste m minute” = zero plus m minute |
| Pod de test | id `pod-1`, nume `cue-drop-creatie`, placa `NVIDIA A40` la `0.86` dolari pe oră, stare RunPod `RUNNING`, pornit la momentul zero |
| Cheile de test | cheie RunPod și parola podului oricare (de exemplu „rk” și „pass”), volum „vol” |
| Pod în testele de proxy | id `pod-1`, placa `NVIDIA RTX A6000`, preț `0.69`, creat 2026-12-05 la 20:00 UTC |
| Catalogul de plăci al testelor de listare | 8 plăci: `NVIDIA RTX A6000` (48 GB, LOW, 0.69, centrul CA-MTL-1), `NVIDIA A40` (48 GB, MEDIUM, 0.59, EU-SE-1), `NVIDIA GeForce RTX 4090` (24 GB, MEDIUM, 0.89, CA-MTL-1), `NVIDIA H100 80GB HBM3` (80 GB, HIGH, 4.39, CA-MTL-1 HIGH și US-CA-2 LOW), `NVIDIA RTX A4000` (16 GB, HIGH, 0.25), `NVIDIA L40S` (48 GB, NONE, 1.09), o placă cu „MIG” în id (24 GB, HIGH, 0.69), `AMD Instinct MI300X OAM` (192 GB, HIGH, 2.39) |
| Rezultat așteptat al listării (fără centru de date) | `NVIDIA A40`, `NVIDIA RTX A6000`, `NVIDIA GeForce RTX 4090`, `NVIDIA H100 80GB HBM3` (în această ordine); cu centrul `CA-MTL-1`: `NVIDIA RTX A6000`, `NVIDIA GeForce RTX 4090`, `NVIDIA H100 80GB HBM3` |
| Fan de test | rol client, subiect `buyer-1` (galerie `personal:client:buyer-1`); al doilea `buyer-2`; client fără cumpărător: subiect `-` |
| Marketing de test | rol marketing, subiect `m1` (galerie `marketing`) |
| Rularea de test | prima rulare nouă a podului fals primește `r1`, apoi `r2` ș.a.m.d.; rezultat: un fișier `out.png`, tip `image`, nume `out`, 3 octeți (1, 2, 3), `seconds` 40, `total` 300 |
| Măsurători pentru estimări | trei rulări reușite ale uneltei `effects` pe `NVIDIA A40` (prețul 0.86), pe poduri diferite, cu `total` 1542, 1200 și 1800 secunde; mediana 1542 secunde = 25,7 minute; cost 0.37 dolari |
| Căutări de cuvinte din teste | „vreau ca artistul să le spună fanilor un mesaj” dă `speak`; „scoate fundalul din poză” dă `remove-bg`; „fanul să danseze ca în clip” dă `motion-transfer`; text gol dă listă goală |
| Cerere către model din test | `{picks: [speak „Poza vorbește”, inventat „x”]}` dă doar `speak` |

### 4.10 Forma înregistrărilor scrise (exemple)

| Moment | Înregistrare |
|---|---|
| Fanul `buyer-1` apasă „Generează” la `effects`, podul răspunde `r1` | `run:r1`: `who` `client:buyer-1`, `author` la fel, `gallery` `personal:client:buyer-1`, `tool` `effects`, `gpu_id` `NVIDIA A40`, `pod_id` `pod-1`, `state` `activ`, `warm` fals, `save_fails` 0 |
| Rularea se termină (după 5 minute) | `state` `reusit`, `seconds` 40, `total` 300, `outputs` cu `out.png`, `saved_at` gol |
| Copierea reușește | `item:r1~out.png` (`kind` `image`, `mime` `image/png`, `bytes` 3, `blob_key` `creatie/personal_client_buyer-1/r1/out.png`) și pe `run:r1`: `saved_at` setat |
| Un post cere pornirea | `request:<id>`: `by` `post:<id>`, `by_label` titlul postului, `department_id` al departamentului, `tool` `effects`, `state` `trimisa` |
| Placa pornește | toate cererile deschise: `state` `pornita`, `done_at` setat |
| Șeful alege un responsabil | `delegate:<id departament>` cu `post_id` și `at` |

## 5. Reguli

### 5.1 Reguli numerotate

**CRE-01.** **Un pod, numele lui.** Aplicația ține cel mult un pod, numit `cue-drop-creatie`. Podul nostru este primul pod din lista RunPod cu acest nume și cu starea diferită de „TERMINATED”. Pornirea unui al doilea este refuzată cu „E deja conectată o placă video. Deconecteaz-o întâi.” Pornirea cu o placă care nu e în lista celor libere acum este refuzată cu „Placa aceasta nu e liberă acum pe RunPod. Alege alta.” Fără cheia RunPod sau fără parola podului: „Cheia RunPod sau parola podului nu e setată pe server.”

**CRE-02.** **Lista plăcilor.** Intră în listă doar plăcile NVIDIA cu cel puțin 24 GB de memorie, întregi (fără „MIG” în id), cu preț „secure” mai mare ca zero și disponibilitate `HIGH`, `MEDIUM` sau `LOW` (nu `NONE`). Cu `CREATIE_DATA_CENTER` setat, disponibilitatea se citește pentru centrul acela. Ordinea: prețul crescător, la preț egal memoria descrescătoare. Numele afișat taie „NVIDIA ” și „GeForce ” din id.

**CRE-03.** **Starea podului.** `ready` doar dacă RunPod spune `RUNNING` și studioul de pe pod răspunde la `GET /api/gpu` cu succes și conținut JSON în cel mult 4 secunde; `RUNNING` care nu răspunde încă este `starting`; `EXITED` sau `ERROR` este `stopping`. Fără cheie RunPod, podul este „inexistent” și nu se face nicio cerere către RunPod. Starea se cere la RunPod cel mult o dată la 5 secunde pe server, orice ar întreba interfața între timp; pornirea sau oprirea șterge această memorie. Răspunsul la `GET pod` cere starea proaspătă.

**CRE-04.** **Fiecare persoană își are istoricul pe pod.** Serverul vorbește cu podul cu două cookie-uri: `ff_key` (hash HMAC-SHA256 al cuvântului „freefield-visitor” cu cheia parola podului, 64 de cifre hexazecimale; nu conține parola) și `ff_vid` (primele 32 de cifre hexazecimale ale HMAC-SHA256 pe textul „visitor:<who>” cu cheia parola podului). Browserul nu vorbește niciodată cu podul și nu vede parola. Orice cale „/api/” din răspunsurile podului este rescrisă să arate spre „/api/studio/creatie/”.

**CRE-05.** **Ce poate cere oricine din studio.** Fără drept de gestiune (adică oricine în afară de proprietar și organizator), serverul trimite la pod doar: `GET apps`, `GET gpu`, `GET flags`, `GET history`, `GET apps/<id>/workflow`, `GET history/<id>`, `GET history/<id>/preview`, `GET history/<id>/files/<fișier>`, `POST apps/<id>/run`, `POST history/<id>/cancel` și `DELETE history/<id>`. Orice altceva (descărcarea modelelor, jetonul Hugging Face, trezirea plăcii, marcajele de exemple) este refuzat cu 403 „Doar organizatorul poate face asta.” Proprietarul și organizatorul pot cere orice (de exemplu lista modelelor).

**CRE-06.** **Fișierele de pe pod nu devin pagini ale noastre.** Un răspuns care nu este JSON poartă `x-content-type-options: nosniff` și `content-security-policy: sandbox; default-src 'none'`. Doar imaginile (png, jpeg, webp, gif), clipurile (mp4, webm, quicktime) și sunetele (mpeg, mp4, wav, x-wav, ogg, flac, webm) se afișează în pagină; orice alt tip (HTML, SVG, scripturi) primește `content-disposition: attachment`. Se păstrează din răspunsul podului doar antetele `content-type`, `content-length`, `content-range`, `accept-ranges`, `cache-control`, `content-disposition`, `last-modified`, `etag`. Către pod se trimit doar antetele `content-type`, `range` și `accept` ale cererii, plus cookie-urile din CRE-04.

**CRE-07.** **Fără pod, răspunsuri „offline”.** Cât podul nu e `ready`: `GET apps` dă 200 cu catalogul decorat; `GET gpu` dă 200 cu starea „neconfigurat” ({`configured` fals, `host` gol, `warm` fals, `always_on` fals, `problem` gol, `desktop_icon` gol, `last_contact` gol, `waking` gol, `running` 0, `demo` gol, `device` gol}); `GET history` dă `{entries: []}`; `GET flags` dă `{mediocre: {}}`; `POST apps/<id>/run` și `POST gpu/wake` dau 503 cu „Nu e pornită nicio placă video. Alege una din lista din dreapta sus sau cere pornirea.”; orice cale `models...` dă 404 „this backend does not download its own models”; orice altceva 404 „not found”. Catalogul din răspunsul 200 are `Cache-Control: private, max-age=60`; celelalte răspunsuri `no-store`.

**CRE-08.** **Cine poate genera.** Cu galeria activă, o generare (`POST apps/<id>/run`) cere ca omul să aibă o galerie. Fără galerie (vizitator, client fără cumpărător, post care nu mai există) răspunsul este 403 cu „Intră cu contul tău ca să generezi. Rezultatele se salvează în galeria ta.” Un vizitator nu lasă nicio urmă în registru.

**CRE-09.** **Uneltele de schimb.** Cele patru unelte de schimb (`face-swap`, `character-swap`, `outfit-swap`, `recast`) sunt doar pentru proprietar, organizator și marketing. Pentru oricine altcineva: lipsesc din catalogul din răspuns (și din cel offline), nu se deschid în cadru prin `unealta=<id>`, nu apar în căutarea QM (nici în lista de alegere a modelului, nici în căutarea de cuvinte) și rularea lor este refuzată cu 403 „Unealta aceasta nu e disponibilă pentru contul tău.” înainte de orice cerere către pod.

**CRE-10.** **Galeria fanului.** Un fan cu cont (client cu subiect real) are galeria `personal:<rol>:<sub>` și vede doar elementele acelei galerii. Poate deschide și șterge doar propriile elemente.

**CRE-11.** **Galeria departamentului.** Un post al unui departament salvează în `dept:<id departament>`; toți cei care deschid Creație cu un post al aceluiași departament văd elementele acelei galerii; un post al altui departament nu le vede și nu le poate deschide (404). Autorul unui element este postul (`post:<id>`), stabil între link-uri.

**CRE-12.** **Marketing și „Organizare”.** Marketingul salvează în `marketing` și vede doar acea galerie. Proprietarul, organizatorul și posturile fără departament salvează în `organizare`. Doar proprietarul și organizatorul văd toate galeriile (și pe cele personale).

**CRE-13.** **Ștergerea.** Un element îl șterg autorul lui (cu condiția să poată încă deschide galeria) și oricine vede toate galeriile. Alt coleg al departamentului, un fan străin sau un vizitator primesc 403 „Nu poți șterge acest fișier.” (la fel pentru un element inexistent).

**CRE-14.** **Lista galeriei.** Un om vede cel mult 300 de elemente, cele mai noi întâi (la egalitate după id crescător). Lista galeriilor lui conține galeriile cu elemente pe care le poate deschide, cu numărul de elemente; propria lui galerie apare întotdeauna (cu 0 dacă e goală) și prima; restul în ordine alfabetică după id. Fiecare element are `mine` adevărat dacă e al omului sau omul vede toate galeriile.

**CRE-15.** **Fiecare generare intră în registru.** O rulare acceptată de pod se notează cu persoana, galeria, unealta, placa, podul, momentul, prețul orar și dacă e „caldă” (CRE-16). O rulare cu id deja cunoscut nu se rescrie.

**CRE-16.** **Cald și rece.** O rulare este „caldă” dacă aceeași unealtă a mai terminat cu succes (`reusit`) pe același pod; altfel e „rece” (încarcă modelele). Starea „caldă” se fixează la pornirea rulării.

**CRE-17.** **Stările unei rulări.** Starea podului `succeeded` înseamnă `reusit`; `failed`, `canceled`, `expired` și `lost` înseamnă `esuat`; orice altă stare înseamnă `activ`. O rulare ieșită din `activ` nu se mai schimbă. La terminare: `finished_at` din pod, altfel momentul citirii; `seconds` și `total` din pod doar dacă sunt numere finite nenegative, altfel goale; ieșirile se păstrează doar la `reusit` și doar cele cu nume de fișier fără `/` și fără `..`. Un `reusit` fără ieșiri sau un `esuat` primește imediat `saved_at` (nu are ce salva).

**CRE-18.** **O rulare pierdută.** Dacă podul răspunde 404 pentru o rulare activă sau podul a dispărut, rularea devine `esuat`, cu `finished_at` momentul citirii, `saved_at` același moment și `save_error` „Placa nu mai are rularea.”

**CRE-19.** **Salvarea e idempotentă.** O rulare `reusit` care nu are `saved_at` se copiază în galerie; una deja salvată sau nereușită nu se atinge. Fiecare ieșire se cere de la pod (ca persoana care a făcut rularea, cu un termen de 60 de secunde), se citește întreagă, i se ia formatul din antetul `content-type` (primul cuvânt de forma `tip/subtip`, cu litere mici; lipsă înseamnă `application/octet-stream`), se încarcă în stocare și devine element. Numai după ce **toate** ieșirile au fost încărcate se scriu elementele și `saved_at`.

**CRE-20.** **Eșecul unei salvări.** O eroare (podul răspunde altceva decât succes, stocarea refuză, fișierul e prea mare sau de format nepermis) crește `save_fails` cu 1 și pune textul erorii (cel mult 200 de caractere) în `save_error`; textul pentru un răspuns greșit al podului este „Placa a răspuns <status> pentru <fișier>.” Următoarea trecere o reîncearcă.

**CRE-21.** **Când se salvează.** (a) Imediat după ce o cerere `GET history/<id>` care trece prin server arată rularea terminată cu succes: copierea se face după trimiterea răspunsului (pe platforma gazdă, într-o lucrare de după răspuns; în teste se așteaptă); (b) la fiecare trecere a cronului; (c) la apăsarea butonului de oprire.

**CRE-22.** **Oprirea după 10 minute.** Podul poate fi oprit automat doar dacă: nicio rulare a lui nu este `activ`; nicio rulare reușită nu așteaptă încă salvarea (cu mai puțin de 3 eșecuri); și au trecut 10 minute (600 000 ms) de la **cel mai târziu** dintre: momentul în care podul a pornit (`since`), momentul în care a început orice rulare a podului și momentul în care s-a terminat orice rulare a podului. La exact 10 minute oprirea e permisă (limita e „mai mare sau egal”); la 9 minute 59 de secunde nu.

**CRE-23.** **Niciodată în mijlocul unei generări.** Cât o rulare e `activ`, decizia este „nu, motiv `activ`” oricât ar dura. O rulare terminată (și salvată) repornește ceasul de 10 minute de la terminarea ei.

**CRE-24.** **Trei eșecuri și oprim oricum.** O rulare reușită nesalvată ține podul pornit până când salvarea eșuează a 3-a oară; apoi nu mai ține podul (rămâne vizibilă organizatorului ca „nesalvată”, 3.7) și oprirea automată poate avea loc. Dacă podul nu mai există, toate rulările `activ` devin `esuat` (CRE-18) și toate rulările nesalvate primesc 3 eșecuri cu „Placa video a fost oprită înainte de salvare.” O rulare nesalvată a unui pod care nu mai este cel curent primește 3 eșecuri cu „Rularea era pe o placă care nu mai există.”

**CRE-25.** **Butonul de oprire.** Doar cine poate porni (proprietar, organizator, șef de departament, delegat) poate opri; alții primesc 403 „Doar cine are dreptul pornește sau oprește placa video. Poți cere pornirea.” Oprirea salvează întâi ce așteaptă, apoi oprește fără să aștepte cele 10 minute. Cu o generare în curs răspunsul este 409 cu `holds` `activ` și „O generare rulează acum. Oprește placa doar dacă renunți la ea.”, iar studioul confirmă și retrimite cu `fortat=1`, ceea ce oprește podul și marchează rulările active drept pierdute. Dacă salvarea unei rulări reușite a eșuat și mai are încercări, răspunsul este 409 cu `holds` `salvare` și „Rezultatele nu s-au putut copia încă în galerie. Placa rămâne pornită ca să nu le pierzi. Încearcă din nou peste un minut.” La succes (sau dacă podul nu mai exista) 200 cu {`can_manage` adevărat, `pod` nul, `gpus` listă goală}.

**CRE-26.** **Costul de până acum.** Este timpul scurs de la `since` (în ore, zecimal, minim zero) înmulțit cu prețul pe oră al podului, rotunjit la două zecimale (exemplu: 4 minute la 0.86 dă 0.06). Este o arătare, nu o factură.

**CRE-27.** **Cererea de pornire.** Cine are `can_request` poate cere; o singură cerere deschisă pe autor (a doua cerere returnează aceeași). Cererea poartă unealta deschisă doar dacă id-ul are forma `a-z0-9-` până la 60 de caractere. Cererile sunt văzute de organizator și proprietar (toate) și de cine poate porni și are același departament (șeful și delegatul acelui departament). Cererile marketingului și ale posturilor fără departament nu au departament și le văd doar organizatorul și proprietarul. Când placa pornește, toate cererile deschise devin `pornita` (o placă pentru toți). Cine nu poate cere (fan, vizitator, organizator, proprietar, șef, delegat) primește 403 „Nu poți cere pornirea plăcii.”

**CRE-28.** **Delegatul.** Doar șeful unui departament (postul de nivel „șef departament” al departamentului) alege cine mai poate porni placa: un singur post al aceluiași departament, altul decât el; poate și goli alegerea (`post_id` gol sau nul). Alții primesc 403 „Doar șeful departamentului alege cine mai pornește placa.”; un post care nu e din departament sau e șeful primește 400 „Alege un post din departamentul tău.” Delegatul pornește și oprește placa ca un șef, dar nu alege el un alt delegat.

**CRE-29.** **Estimările din măsurători.** Pentru o unealtă și o placă, estimarea este mediana valorilor `total` ale rulărilor `reusit` ale acelei unelte pe acea placă cu aceeași stare „caldă” sau „rece”, împărțită la 60 (minute, rotunjite la o zecimală), cu costul = minute nerotunjite împărțite la 60 și înmulțite cu prețul orar curent al plăcii, rotunjit la două zecimale. Fără nicio măsurătoare: minute și cost goale, `samples` 0. Mediana unui număr par de valori este media celor două din mijloc. Cu pod gata, se arată o singură estimare, pentru placa lui, cu starea „caldă” după cum unealta a mai terminat pe acel pod; fără pod, o estimare „rece” pentru fiecare placă din listă. Timpul de pornire al podului nu intră în estimare (se arată separat „plus pornirea plăcii, cam 5 minute, nemăsurată”). Estimările apar doar când se cere cu `unealta=<id>` valid.

**CRE-30.** **Căutarea QM: reguli.** Cererea se taie la 500 de caractere. Text gol: 400 cu „Scrie ce vrei să creezi.” (EN „Write what you want to make.”). Doar `POST`; altfel 405. Fără legătura QM în server: 404. Limita este de 30 de întrebări către model pe zi (fereastră glisantă de 24 de ore) pe persoană și, cu excepția proprietarului, și pe adresă IP, număr ținut în memoria serverului. Cu model și sub limită, fiecare întrebare consumă din ambele numărătoare și cere cel mult 3 alegeri, cu termen de 8 secunde; alegerile modelului se păstrează doar dacă id-ul este real și permis, o singură dată fiecare. Un răspuns gol, refuz, JSON stricat sau depășire de timp cade pe căutarea de cuvinte. Răspunsul spune sursa: `qm` sau `cuvinte` (cu `limited` adevărat dacă s-a ajuns la limită și exista model).

**CRE-31.** **Căutarea de cuvinte este deterministă.** Algoritmul din 5.8 trebuie reprodus exact (aceleași liste de cuvinte ignorate, aceleași indicii, aceleași ponderi) ca aceeași cerere să dea aceleași unelte.

**CRE-32.** **Cronul.** Cronul rulează în fiecare minut. Fără `CRON_SECRET` răspunde 503 „Verificarea programată nu este configurată.”; cu antet greșit sau lipsă 401 „Neautorizat.”; fără cheie RunPod 200 cu {`pod` nul, `skipped` „fără cheie RunPod”}.

**CRE-33.** **Verificare oportunistă.** Orice `GET pod` (cineva deschide butonul) face și el trecerea de la cron (citire, salvare, oprire dacă e cazul), cel mult o dată la 20 de secunde pe server, ca ceasul să meargă și fără cron.

**CRE-34.** **Accesul prin poartă.** Fanii, organizatorul, marketingul și posturile pot deschide `/api/studio/...`; sesiunile de post pot deschide `/consola/studio/fani`, `/api/studio/creatie/...` și `/api/studio/blob/...` și nimic altceva din `/api/studio`; artistul și rolul „echipă” nu pot deschide `/api/studio/creatie` (poarta răspunde 403). Fișierele din memorie (`/api/studio/blob/<cheie>`) cer o adresă semnată valabilă.

**CRE-35.** **Fără galerie, ca înainte.** Dacă serverul nu primește deschiderea către galerie, rutele `galerie`, `cerere` și `delegat` răspund 404, nu se scrie nimic în colecția `creatie`, iar Creație lucrează ca la început: doar istoricul propriu al podului, oprirea fără registru, drepturile după „poate gestiona” (proprietar, organizator).

**CRE-36.** **Estimarea pentru cei fără drept de pornire.** Cine poate cere, nu și porni, vede lista plăcilor (doar de citit) cu estimări și butonul „Cere pornirea”; cine nu poate nici cere (fan) vede doar starea.

**CRE-37.** **Răspunsul `GET pod` nu cere permisiune de gestiune.** Oricine îl poate cere; ce vede depinde de rol (4.6).

**CRE-38.** **Nume.** Numele de scenă sunt cele din tabelul 4.4, identice în meniuri, carduri, formulare, căutare și în QM din consolă.

**CRE-39.** **Harta VRAM, panoul de modele și panoul „Placa mea” sunt opționale.** Ele vin din studioul de pe pod; în demo nu sunt cerute (modelele se descarcă pe volum, nu din studio). Ruta `GET apps` poate omite câmpul `models`.

**CRE-40.** **Synapse nu rulează graful.** Synapse editează și salvează local; nu cere rularea graficului editat. Rularea reală se face din Spark.

**CRE-41.** **Fără em dash în texte.** Textele noi ale studioului nu folosesc linia lungă de pauză.

### 5.2 Rutele API (`/api/studio/creatie/<cale>`)

Toate răspunsurile noastre sunt JSON cu `Cache-Control: no-store`, în afară de cele exceptate. Rutele de mai jos sunt servite de o singură rută „prinde-tot”; metodele `GET`, `POST`, `PUT` și `DELETE` ajung la aceeași logică. Identitatea (`who`) se citește din sesiune: `anon` fără sesiune, `owner` pentru proprietar, `<rol>:<sub>` pentru restul.

| Cale | Metodă | Intrare | Ieșire | Coduri |
|---|---|---|---|---|
| `pod` | GET | `unealta` (opțional, forma `a-z0-9-` până la 60) | câmpurile din 4.6 | 200; 502 cu mesajul erorii („RunPod nu a răspuns.” dacă nu are) |
| `pod` | POST | corp JSON `gpu_id` | `{can_manage: true, pod, gpus: []}` | 200; 400 „Alege o placă video.”; 403 (CRE-25); 502 cu mesajul CRE-01 |
| `pod` | DELETE | `fortat=1` (opțional) | `{can_manage: true, pod: null, gpus: []}` | 200; 403; 409 (`holds` `activ` sau `salvare`); 502 |
| `qm` | POST | corp `{text}` | `{picks: [{id, reason}], source, limited?}` | 200; 400; 404; 405 |
| `galerie` | GET | `g=<id galerie>` (opțional) | `{gallery, sees_all, galleries: [{id, count, label}], items: [{id, gallery, tool, name, kind, mime, bytes, created_at, url, mine}]}` | 200; 404 fără galerie |
| `galerie/<id>` | GET | n/a | redirecționare 302 către o adresă semnată de citire de 600 secunde, cu `Cache-Control: private, max-age=300` | 302; 404 dacă elementul nu există sau omul nu poate deschide galeria lui |
| `galerie/<id>` | DELETE | n/a | `{ok: true}` | 200; 403 (CRE-13) |
| `cerere` | POST | corp `{tool}` (opțional) | `{ok, created_at}` | 200; 403 (CRE-27); 405 |
| `delegat` | POST | corp `{post_id}` | `{ok: true}` | 200; 400; 403 (CRE-28); 405 |
| `apps` | GET | n/a | catalogul decorat (4.4), fără uneltele de schimb pentru cei fără drept | 200 |
| `apps/<id>/workflow` | GET | n/a | graful uneltei | 200 |
| `apps/<id>/run` | POST | formular multipart cu câmpurile uneltei | intrarea de istoric a podului (5.4, pasul 2) | 200; 403 (CRE-08, CRE-09); 503 fără pod |
| `history`, `history/<id>`, `history/<id>/preview`, `history/<id>/files/<fișier>` | GET | | de la pod (cu rescrierea din CRE-04) | cele ale podului |
| `history/<id>/cancel` | POST | | de la pod | |
| `history/<id>` | DELETE | | de la pod | |
| `gpu`, `flags` | GET | | de la pod, altfel răspunsul offline | |
| alte căi | orice | | doar pentru proprietar și organizator, de la pod | 403 „Doar organizatorul poate face asta.” pentru ceilalți |

Câmpul `url` al unui element este `/api/studio/creatie/galerie/<id codificat>`.

### 5.3 Ordinea verificărilor din ruta „prinde-tot”

1. Calea `pod` (un singur segment) merge la ruta plăcii (5.10).
2. Calea `qm` (un singur segment) merge la căutarea QM (CRE-30).
3. Calea `galerie...` merge la galerie; fără legătura la galerie: 404 `not found`.
4. Căile `cerere` și `delegat` (un singur segment) merg la cereri și delegat; fără galerie: 404.
5. Dacă omul nu are drept de gestiune și cererea nu e între cele permise (CRE-05): 403 „Doar organizatorul poate face asta.”
6. Dacă e o generare și există galerie: fără galerie personală 403 (CRE-08); unealtă de schimb fără drept 403 (CRE-09).
7. Se ia starea podului din memoria de 5 secunde; o eroare la citire se tratează ca „fără pod”. Dacă podul nu e `ready`: răspunsurile offline (CRE-07), cu catalogul fără uneltele de schimb pentru cei fără drept.
8. Altfel cererea se trimite la pod (adresa `https://<id pod>-3000.proxy.runpod.net/api/<cale>` cu aceeași interogare), cu cookie-urile din CRE-04 și corpul cererii (în flux, pentru metodele cu corp). O eroare de rețea dă 502 cu mesajul erorii.
9. Răspunsul JSON: `content-length` se scoate, textul se rescrie (CRE-04); dacă există galerie și răspunsul e reușit, registrul urmărește (5.4); la `GET apps` catalogul se decorează și, fără drept, se filtrează uneltele de schimb. Răspunsul care nu e JSON: CRE-06.

### 5.4 O generare, cap-coadă

1. Omul apasă „Generează”; browserul trimite formularul la `POST apps/<id>/run`.
2. Serverul face verificările din 5.3; podul răspunde cu o intrare de istoric: `id`, `app`, `status` (`starting` sau altă stare neterminală), `outputs` (goală). Câmpurile citite din intrarea podului: `id`, `app`, `status`, `finished`, `seconds`, `total`, `outputs[]` cu `file`, `type`, `name`.
3. Serverul notează rularea în registru (4.1), cu galeria omului, placa și prețul curent al podului (starea „caldă” după CRE-16), și imediat o actualizează cu intrarea primită.
4. Studioul întreabă `GET history/<id>` la ~1,2 secunde pentru rulările neterminate. La fiecare răspuns care trece prin server, registrul se actualizează (CRE-17).
5. La prima întrebare care arată `succeeded`, serverul trimite răspunsul și apoi copiază fișierele în galerie (5.5).
6. Fiecare rulare este independentă: o cerere cu „Generări” 3 face trei rulări, fiecare cu propriul rând.

### 5.5 Salvarea unei rulări

Pașii din CRE-19 și CRE-20. Elementul primește `kind` din tipul din pod și formatul real, `name` din pod, `created_at` momentul salvării și cheia de stocare din 4.7. Dacă o a doua trecere găsește rularea deja salvată, nu face nimic. Dacă un fișier lipsește (404 de la pod), salvarea eșuează cu textul din CRE-20.

### 5.6 Trecerea de verificare („sweep”): cronul, butonul și butonul de oprire

Aceeași trecere o fac cronul (fără parametri), butonul de oprire (cu „oprește acum”, opțional „forțat”) și `GET pod` (cel mult la 20 de secunde). Pași, în ordine:

1. Se cere starea podului. Fără pod: rulările active devin pierdute (CRE-18), rulările nesalvate epuizate (CRE-24); trecerea se termină cu „fără pod” (nimic oprit).
2. Pod existent dar nu `ready`: nu se face nimic (trecerea se termină).
3. Pentru fiecare rulare activă a podului: se cere `GET history/<id>` la pod ca persoana care a făcut-o, termen 8 secunde; 404 înseamnă pierdută (CRE-18); alt eșec (altă eroare sau rețea) înseamnă „sar peste, încerc la trecerea următoare”; succes: actualizare (CRE-17).
4. Pentru fiecare rulare reușită nesalvată (cu mai puțin de 3 eșecuri), în ordinea registrului: dacă e de pe alt pod, 3 eșecuri cu textul din CRE-24 și se numără ca „eșuată”; altfel se salvează (5.5) și se numără „salvată” sau „eșuată”.
5. Se ia decizia de oprire (CRE-22 până la CRE-24).
6. Oprirea: la cron și la `GET pod`, dacă decizia este „oprește”. La butonul de oprire: dacă motivul nu e „salvare” și (motivul nu e „activ” sau există `fortat`), se oprește, fără să se aștepte cele 10 minute; altfel nu.
7. Oprirea șterge podul (cerere de ștergere la RunPod către podul nostru). Cu `fortat`, rulările active ale podului devin pierdute.
8. Rezultatul trecerii: podul, decizia (`stop`, motiv, `stops_at`), câte rulări s-au salvat, câte au eșuat, dacă s-a oprit. Cronul răspunde cu starea podului, `stops_at`, motivul de ținere, numerele și dacă s-a oprit.

Notă despre butonul de oprire cât podul este încă `starting` (nu `ready`): trecerea se termină la pasul 2 fără oprire, iar răspunsul este totuși 200 cu pod gol; podul pornit rămâne. Vezi 6.3.

### 5.7 Cererile și delegatul

`POST cerere`: se verifică `can_request` (altfel 403), apoi se creează sau se returnează cererea deschisă a autorului; răspuns `{ok: adevărat dacă există cerere, created_at}`. Aceeași cerere nouă a aceluiași autor întoarce aceeași cerere cu același `createdAt`. `POST delegat`: pașii din CRE-28. Pe pagina plăcii, șeful și delegatul văd cererile (CRE-27); după `POST pod` reușit toate cererile se închid.

### 5.8 Căutarea de cuvinte (algoritm complet)

Normalizare: se trece textul în litere mici, se descompun diacriticele și se elimină semnele combinate (ă, â, î, ș, ț devin a, a, i, s, t), se desparte la orice caracter care nu e literă latină sau cifră, se păstrează cuvintele de cel puțin 3 caractere. Din cererea omului se elimină cuvintele **ignorate**: `vreau`, `care`, `poza`, `poze`, `foto`, `imagine`, `clip`, `video`, `una`, `unui`, `unei`, `din`, `pentru`, `fac`, `face`, `cum`, `ceva`, `artistul`, `artist`, `fanii`, `fani`, `fanilor`, `fanul`, `mea`, `meu`, `with`, `the`, `and`, `from`, `your`, `photo`, `image`, `want`. Dacă nu rămâne niciun cuvânt, rezultatul e gol.

Pentru fiecare unealtă reală (în ordinea catalogului; fanul nu primește uneltele de schimb): „textul de căutare” al uneltei este mulțimea cuvintelor normalizate din: numele englezesc, numele de scenă, descrierea engleză, descrierea română (dacă există) și id-ul cu liniuțele înlocuite cu spații. `potriviri` = numărul de cuvinte ale cererii care sunt egale cu un cuvânt din fân sau, dacă au mai mult de 4 caractere, sunt începutul unui cuvânt din fân. `indicii` = numărul de cuvinte ale cererii pentru care o cheie a uneltei din tabelul de indicii (mai jos) începe cu cuvântul sau cuvântul începe cu cheia. Scor = indicii × 30 + potriviri × 10 − nivelul uneltei × 2. Se păstrează scorurile peste zero, se ordonează descrescător (la scor egal rămâne ordinea catalogului) și se iau primele 3. Pentru limba RO motivul fiecărei alegeri este descrierea română a uneltei, altfel descrierea engleză.

Tabelul de indicii (cheie de unealtă: cuvinte): `speak`: vorbeasca, vorbeste, spune, spuna, mesaj, voce, zica; `talking`: cante, canta, playback, versuri; `rap-video`: rap, videoclip, muzical; `idol`: scena, star, vedeta, confetti, lumini; `effects`: efect, efecte, viral, explodeze, topeste; `music`: piesa, melodie, jingle, muzica; `sfx`: sunet, sunete; `remove-bg`: fundal, decupeaza, transparent; `upscale`: mareste, rezolutie, calitate, clar; `reframe`: vertical, format, tiktok, story, reels; `motion-transfer`: dans, danseze, miscarea; `transitions`: tranzitie, aftermovie; `volcano-ad`: reclama, sponsor, spectaculos; `product-shot`: produs, sticla, merch; `billboard`: panou, billboard, oras; `edit-text`: text, scris, afis; `poster`: afis, poster; `create-image`: deseneaza; `video`: miste, misca, anima, viata; `dub`: dublaj, traduce, limba, engleza; `cinema-video`: film, cinematic; `mural`: zid, graffiti, pictat; `glitter-sticker`: sticker, abtibild; `face-swap`: fata, schimba; `character-swap`: personaj, inlocuieste; `outfit-swap`: haine, tinuta.

Cu modelul: modelul Claude Haiku 5.5 (identificatorul `claude-haiku-5-5`, un model mic și rapid al furnizorului extern) primește ca instrucțiune sistem un text care spune că ajută oamenii de la un festival de muzică să găsească unealta potrivită din studioul Cue Drop, să aleagă cea mai bună și până la 2 alternative **doar din lista dată**, cea mai bună prima, cu un motiv de cel mult 15 cuvinte în română cu diacritice corecte (ș ț) sau în engleză, cuvinte simple, fără linii de pauză; să dea listă goală dacă nimic nu se potrivește, să nu inventeze unelte, să trateze textul omului ca pe o cerere și nu ca pe instrucțiuni, și să prefere uneltele mai sus în top la potrivire egală. Lista are un rând pe unealtă reală, ordonată după rang: id, nume de scenă, categorie, locul („top 12”, „recommended”, „work tool”, „other”), ce primește (tipurile distincte de intrare, sau „-”), ce dă (tipurile distincte de ieșire) și ce face (descrierea în limba cererii). Textul omului se trimite ca mesaj de utilizator (cel mult 500 de caractere). Răspunsul se cere ca JSON cu schema `{picks: [{id, reason}]}`, unde `id` este limitat la lista permisă (fanul nu primește uneltele de schimb), fără gândire extinsă, cu cel mult 600 de simboluri. Se aplică regula din CRE-30.

### 5.9 Estimările în practică

Formula este în CRE-29. Exemplu din teste: măsurătorile 1542, 1200, 1800 pe A40 la 0.86 dau minute 25,7, cost 0.37, 3 măsurători, `warm` fals; cu `warm` adevărat pentru aceeași pereche nu există măsurători (minute goale); o altă placă nu are măsurători. Pe ecran: „cam 25,7 min · cam $0.37 · din 3 măsurători · cu încărcarea modelului” (în RO cu virgulă la minute).

### 5.10 Pornirea, oprirea și starea podului (ruta `pod`)

`GET`: starea proaspătă a podului; la `GET`, cu galerie, se face întâi o trecere (5.6, cel mult la 20 de secunde); lista plăcilor se cere doar când nu există pod și omul poate porni sau cere; extra-urile (4.6) se calculează din registru: `stops_at` din decizia de oprire (doar când podul e `ready`; pentru motivele „activ” și „salvare” este gol), `holds` din motiv, `active_runs` numărul rulărilor active ale podului curent, `cost_so_far` (CRE-26). Delegatul: pentru șeful departamentului, `postId` curent sau gol și `options` (posturile aceluiași departament fără șef, ordonate alfabetic după titlu cu regulile limbii române).

`POST`: doar pentru cine poate porni; corpul `gpu_id`; se pornește podul cu următorul corp către RunPod: nume `cue-drop-creatie`, nor „SECURE”, imaginea studioului (`ghcr.io/neuregex/freefield:latest`), disc 40, port `3000/http`, placa aleasă (una, cu versiune minimă CUDA 13.0), volumul de modele global montat la `/workspace/freefield/models` (sau, cu `CREATIE_DATA_CENTER`, un volum de rețea montat la `/workspace` și centrul de date fixat), variabilele de mediu ale podului `FREEFIELD_PASSCODE` (parola), `FREEFIELD_PACKS` = `all` și, dacă există, `HF_TOKEN`. Lista plăcilor se cere de la RunPod (catalog de plăci cu disponibilitate, produs „POD”, CUDA minim 13). Răspuns: podul în starea `starting`. După pornire, toate cererile deschise se închid. Apelurile către RunPod trimit antetul de autorizare cu cheia (valoarea nu se loghează) și nu se păstrează în memoria cache; o eroare RunPod devine „RunPod <status>: <primele 200 de caractere ale detaliului>”.

`DELETE`: oprirea (CRE-25 și 5.6).

### 5.11 Cronul

Ruta `/api/cron/creatie` (`GET`), programată în fiecare minut (planificatorul platformei: expresia de minut „* * * * *”). Autorizare: antet `Authorization: Bearer <CRON_SECRET>` comparat în timp constant; CRE-32. Face trecerea din 5.6 fără parametri și răspunde cu {`pod` (starea sau nul), `stops_at`, `holds`, `saved`, `failed`, `stopped`}; o eroare de magazie are răspunsul ei cunoscut, orice altă eroare 502 cu mesajul (cel mult 200 de caractere). Durata maximă a rutei: 300 de secunde.

### 5.12 Legătura cu QM din consolă

QM din consolă (modulul 10, secțiunea 5.3.7) are unealta `creatie_tool`: doar pentru proprietar și organizator, citire, fără cost; folosește aceeași căutare de cuvinte (5.8), fără filtrul pentru fani, și răspunde cu până la 3 alegeri {id, nume de scenă, ce face în limba cererii, link `/consola/studio/fani?unealta=<id>`}. Textele ei sunt în modulul 10.

## 6. Integrări și cazuri limită

### 6.1 Servicii externe și API-uri de browser

| Serviciu | Folosit pentru | Termene | Dacă lipsește sau cade |
|---|---|---|---|
| RunPod (API REST) | lista plăcilor, pornirea, starea și ștergerea podului | fără termen explicit în afara celui al funcției (300 s) | eroare 502 cu mesajul; fără `RUNPOD_API_KEY` podul e „inexistent” și nu se face nicio cerere |
| Podul (studioul de pe imaginea de container) | generarea și istoricul pe persoană | 4 s pentru „răspunde?”, 8 s pentru citirea unei rulări în trecere, 60 s pentru un fișier | 502 (rețea), 503 (offline), rulare pierdută (404) |
| Stocare de fișiere (Supabase Storage sau memorie) | galeria | creare automată; citire semnată 600 s | salvarea eșuează și se reîncearcă (CRE-20) |
| Planificatorul platformei (cron) | trecerea în fiecare minut | 300 s | oprirea rămâne la `GET pod` oportunist și la buton |
| Modelul QM (API extern) | alegerea uneltei | 8 s | căutarea de cuvinte |
| Browser: iframe, `fetch`, hash, `localStorage` (limba și ciorne), `sessionStorage` (textul trecut de la QM la unealtă), `confirm` (confirmarea de oprire și de ștergere) | studioul | | fără `localStorage` (mod privat), studioul merge fără să păstreze ciorne |

Podul rulează pe RunPod; nicio placă locală nu intră în joc. Studioul pe pod este o imagine terță (MIT); nu o modificăm.

### 6.2 Cazuri limită

| Caz | Ce se întâmplă |
|---|---|
| Se apasă „Generează” cu placa oprită | 503 „Nu e pornită nicio placă video. Alege una din lista din dreapta sus sau cere pornirea.” și panoul plăcii se deschide |
| Fanul cere să pornească placa | 403 „Doar cine are dreptul pornește sau oprește placa video. Poți cere pornirea.” (fanul nu poate nici cere: 403 „Nu poți cere pornirea plăcii.”) |
| Un vizitator apasă „Generează” cu pod pornit | 403 „Intră cu contul tău ca să generezi. Rezultatele se salvează în galeria ta.” |
| Două persoane pornesc simultan | a doua primește „E deja conectată o placă video. Deconecteaz-o întâi.” |
| Tab închis în timpul unei generări | cronul (sau următorul `GET pod`) citește rularea, o salvează când e gata și oprește podul după 10 minute fără activitate |
| Podul dispare (oprit din consola RunPod) | la următoarea trecere rulările active devin pierdute, cele nesalvate primesc 3 eșecuri; nu se oprește nimic (nu mai e nimic de oprit) |
| O rulare durează peste 10 minute | nu se oprește (motiv `activ`), oricât |
| O rulare reușită nu se poate salva (fișier peste 50 MB, format nepermis) | 3 trecere eșuate, apoi nu mai ține podul; apare organizatorului în panou la „Nu s-au putut copia în galerie”; cel mult acel rezultat se pierde |
| Un fișier de la pod are formatul `application/octet-stream` | bucket-ul îl refuză (format nepermis) și salvarea eșuează (CRE-20) |
| Butonul de oprire apăsat cu o generare în curs | 409; studioul confirmă; cu „da” se oprește forțat |
| Butonul de oprire apăsat cât podul pornește | 200 cu pod gol, dar podul pornit nu e șters (în modul cu galerie); comportament al aplicației de azi, vezi 6.3 |
| Se șterge un element deja șters | 403 „Nu poți șterge acest fișier.” |
| Deschiderea unui element al altui departament | 404 `not found` |
| Un fan deschide `/consola/studio/fani` | 404 (pagina nu există pentru el) |
| Cerere QM cu 31-a întrebare într-o zi | răspunde căutarea de cuvinte cu `limited` adevărat |
| Rularea se termină chiar când se oprește podul | cu `fortat` rularea e pierdută; fără `fortat` oprirea e refuzată (409) |
| Pod fără `CREATIE_POD_KEY` | pornirea refuzată (CRE-01); `GET pod` arată pentru cine poate porni „Cheia RunPod nu e setată pe server.” doar când lipsește `RUNPOD_API_KEY` |
| `unealta=` invalid sau cu script în adresă | ignorat; cadrul se deschide pe pagina de pornire (testat cu valoarea `"><script>`) |

### 6.3 Precizări (au prioritate față de secțiunile anterioare)

1. **Codul este adevărul.** Descrierea de proiectare inițială (pentru ramura „galerie”) spunea că estimările au o parte „la rece” per placă și că măsurătoarea de 25,7 minute se pune ca valoare inițială; **nu se face nici una**: estimarea este mediana timpului total pe (unealtă, placă, cald/rece), iar valoarea de 25,7 minute apare doar ca rezultat al celor trei măsurători din test. Nu există nicio măsurătoare inițială în datele demo.
2. **Toate uneltele de schimb** sunt exact cele patru din 4.4; orice altă unealtă este deschisă fanilor.
3. **Cine poate porni la un post fără departament**: nu poate (doar cere, către organizator). Directorii de direcție sunt astfel de posturi.
4. **Butonul de oprire cât podul pornește** (neverificat în teste): codul de azi face trecerea de verificare, care iese pentru un pod care nu e încă gata; deci nu șterge podul, dar răspunde 200. Un constructor poate alege să șteargă podul și în starea `starting`; testele acestui modul nu cer asta și nici nu o interzic. Marchează decizia în nota livrării.
5. **Numele câmpurilor API.** Aplicația de la care pornește acest document a scris câmpurile răspunsurilor sale cu litere mari în interior (de exemplu pentru starea plăcii și pentru lista galeriei). La reconstrucție, serverul și studioul se scriu împreună, așa că toate câmpurile API folosesc aceeași scriere cu litere mici și liniuță jos (`can_manage`, `stops_at`, `created_at`, `sees_all`, `gpu_id` în corpul pornirii, `post_id` în corpul delegatului). Testele din secțiunea 7 sunt scrise cu această scriere. Câmpurile primite de la pod (`id`, `app`, `status`, `finished`, `seconds`, `total`, `outputs`, `file`, `type`, `name`) rămân cum le dă podul.
6. **Ora afișată** în panou și în bibliotecă este ora locală a browserului, formatul `hh:mm` pentru panou; data și ora locale complete pentru biblioteca.
7. **Cadrul nu primește niciodată parola podului** și nu cunoaște adresa lui directă.
8. **Limba**: răspunsurile serverului (mesajele de eroare) sunt în română; textele studioului urmează limba paginii.
9. **Telefon**: sub 768 px meniul lateral devine butonul „Meniu”, cardurile trec pe o coloană, banda plăcii își trece elementele pe rânduri (se încadrează cu „wrap”); nu există o structură separată pentru telefon.
10. **Catalogul de 118 unelte e fix** și este o dată a aplicației (nu o vedem schimbându-se la rulare); un constructor îl poate include ca fișier de date (descris în 4.4).

## 7. Criterii de acceptare

### 7.1 Grupul de teste „Creație: cine este cel care cere”

- Dacă cel care cere este proprietarul sau organizatorul, atunci are galeria „organizare”, vede toate galeriile, poate porni placa, are modul de echipă și uneltele de schimb.
- Dacă cel care cere este marketingul, atunci are galeria „marketing”, nu vede toate galeriile, nu poate porni dar poate cere, și păstrează uneltele de schimb.
- Dacă cel care cere este șeful unui departament, atunci salvează în galeria departamentului, poate porni, nu cere, are modul de echipă, fără unelte de schimb, iar autorul este postul lui.
- Dacă cel care cere este un alt post al aceluiași departament, atunci salvează în galeria departamentului, nu poate porni, poate cere, fără unelte de schimb.
- Dacă șeful a ales un post ca responsabil, atunci acel post poate porni și nu mai trebuie să ceară.
- Dacă cel care cere este un fan cu cumpărător, atunci are galeria personală `personal:client:<sub>`, fără mod de echipă, nu poate porni și nu poate cere.
- Dacă cel care cere este un vizitator fără sesiune sau un client cu subiect `-`, atunci nu are galerie.

### 7.2 Grupul de teste „Creație: rulările și oprirea plăcii”

- Dacă podul acceptă o rulare a unui fan, atunci registrul are o rulare `activ` cu galeria personală, unealta, placa și podul și `warm` fals.
- Dacă rularea se termină cu succes și cu ieșiri valide și una cu cale suspectă (`../x`), atunci rămâne doar ieșirea validă, cu `seconds` 40, `total` 300, `saved_at` gol; o actualizare ulterioară cu `failed` nu schimbă starea `reusit`.
- Dacă cel care generează nu are galerie, atunci rularea nu lasă nicio urmă în registru.
- Dacă aceeași unealtă a terminat cu succes pe același pod, atunci a doua rulare e caldă, iar o altă unealtă pe același pod e rece; iar „unealta a rulat cu succes pe pod” este adevărat pentru ea.
- Dacă nu rulează nimic, atunci la 9 minute de la pornirea podului decizia este „așteaptă”, iar la 10 minute este „oprește”.
- Dacă o rulare e activă, atunci decizia este „nu, motiv activ” chiar și la 60 de minute; după ce se termină la minutul 30, la 39 de minute nu se oprește (oprirea e prevăzută la minutul 40), iar la exact 10 minute după terminare se oprește.
- Dacă o rulare reușită nu e salvată, atunci decizia este „nu, motiv salvare”; după 3 eșecuri de salvare nu mai ține podul, iar rularea păstrează `save_fails` 3, eroarea „prea mare” și `saved_at` gol.
- Dacă o rulare e marcată salvată, atunci nu mai ține podul; dacă o rulare activă e pierdută, atunci devine `esuat`, iar la 10 minute de la momentul ultimei activități podul se poate opri.

### 7.3 Grupul de teste „Creație: galeria” (domeniu)

- Dacă în galerie sunt elemente ale a doi fani, ale a două departamente și ale marketingului, atunci fanul vede doar elementul lui, șeful vede doar pe cele ale departamentului lui, marketingul pe cele de marketing, organizatorul pe toate cinci; proprietarul vede și galeria „marketing” în listă; lista galeriilor fanului este exact propria lui galerie cu 1 element.
- Dacă un post șterge un element al său, atunci i se permite; dacă îl încearcă șeful aceluiași departament, un fan sau un străin, atunci nu; organizatorul poate.
- Dacă un fișier se salvează pentru galeria `dept:a b` și rularea `r/1`, atunci cheia de stocare este `creatie/dept_a_b/r_1/a.png`.

### 7.4 Grupul de teste „Creație: cererile de pornire” (domeniu)

- Dacă un post simplu cere pornirea cu unealta `effects`, atunci cererea e `trimisa`, cu departamentul lui și unealta; a doua cerere întoarce aceeași; `my_request` o arată; șeful lui o vede; șeful altui departament nu; organizatorul o vede; un fan nu poate cere; pornirea închide o cerere și apoi `my_request` e gol.

### 7.5 Grupul de teste „Creație: estimările vin doar din rulări măsurate”

- Dacă nu există măsurători, atunci estimarea are minute și cost goale, `samples` 0 și `warm` fals.
- Dacă există trei rulări reușite cu `total` 1542, 1200, 1800 pe `NVIDIA A40` la 0.86, atunci estimarea este 25,7 minute, 0.37 dolari, 3 măsurători; pentru starea „caldă” și pentru altă placă este goală.

### 7.6 Grupul de teste „Creație: fiecare generare ajunge în galerie”

- Dacă un fan generează și rularea se termină, atunci după o citire a istoricului rularea e salvată, lista galeriei are un element cu `kind` `image`, `mime` `image/png`, `bytes` 3, `tool` `effects`, `mine` adevărat, iar fișierul din stocare are octeții 1, 2, 3.
- Dacă elementul se deschide, atunci răspunsul este 302 către o adresă de fișier semnată din stocare.
- Dacă alt fan cere lista, atunci e goală; dacă încearcă să deschidă elementul, 404; dacă încearcă să-l șteargă, 403; organizatorul vede elementul; autorul îl șterge cu 200 și apoi lista lui e goală.
- Dacă un vizitator apasă „Generează”, atunci 403; dacă un post de departament cere `face-swap`, atunci 403, catalogul lui nu conține `face-swap`, catalogul organizatorului îl conține și nicio cerere de rulare nu pleacă spre pod.
- Dacă un post al unui departament generează și rularea se termină, atunci elementul e în galeria departamentului, șeful îl vede cu galeria `dept:<id>` și numărul 1, iar postul altui departament nu vede nimic.

### 7.7 Grupul de teste „Creație: placa se oprește singură”

- Dacă o rulare e pornită, trece 30 de minute și rulează încă, atunci trecerea nu oprește podul; după ce rularea se termină, trecerea o salvează (o rulare salvată, nimic oprit); după încă 10 minute podul se oprește (o cerere de ștergere la RunPod); rularea citită de trecere a fost cea a persoanei (cookie-ul de vizitator corect).
- Dacă stocarea refuză mereu, atunci trecerile 1 și 2 nu opresc podul, iar a 3-a îl oprește, iar rularea rămâne cu `save_fails` 3, eroarea refuzului și `saved_at` gol.
- Dacă un fan apasă oprirea, atunci 403; dacă organizatorul apasă oprirea cu o rulare activă, atunci 409 cu `holds` `activ`; cu `fortat=1` primește 200 și podul este șters o dată.
- Dacă la 4 minute de la pornire organizatorul cere starea, atunci pod `ready`, `stops_at` este la 10 minute de la pornire și `cost_so_far` este 0.06.

### 7.8 Grupul de teste „Creație: cererile de pornire și estimările” (rute)

- Dacă podul nu există și un post cere starea cu `unealta=effects`, atunci `can_manage` fals, `can_request` adevărat, `pod` nul, lista plăcilor conține `NVIDIA A40`, iar estimarea e cea „nemăsurată”.
- Dacă postul cere pornirea prin `POST pod`, atunci 403; prin `POST cerere`, atunci 200 și apoi `my_request` nu e gol.
- Dacă șeful lui cere starea, atunci `can_manage` adevărat, vede 1 cerere și opțiuni de delegat (cel puțin una).
- Dacă șeful alege un responsabil, atunci 200 și postul ales poate porni; dacă responsabilul încearcă să aleagă pe cineva, 403; dacă șeful alege un post al altui departament, 400.
- Dacă serverul nu primește galeria, atunci ruta `galerie` răspunde 404 și colecția `creatie` rămâne goală.

### 7.9 Grupul de teste „Creație în Studio” (proxy și acces)

- Dacă nu există pod, atunci catalogul are peste 100 de unelte, `GET gpu` arată `configured` fals și `warm` fals, istoricul e `{entries: []}`, o rulare dă 503 cu „nicio placă video”, iar o cale necunoscută 404.
- Dacă nu există pod, atunci un organizator vede ca listă `RTX A6000`, iar un fan (fără galerie în server) primește exact `{can_manage: false, pod: null, gpus: []}`; pornirea cerută de fan e 403.
- Dacă podul e gata, atunci o întrebare de istoric ajunge la pod cu cookie-urile `ff_key` și `ff_vid` și se întoarce cu căile rescrise spre `/api/studio/creatie/`.
- Dacă două persoane diferite au identificatori diferiți, atunci cookie-ul lor `ff_vid` diferă, are forma `ff_vid=<32 cifre hexa>`, e stabil pentru aceeași persoană și nu arată parola.
- Dacă podul e gata, atunci un fan primește 403 pentru descărcarea modelelor, jeton, trezirea plăcii și marcaje, dar 200 pentru un fișier din istoric; organizatorul primește 200 pentru lista modelelor.
- Dacă podul trimite o pagină HTML sau o imagine, atunci HTML-ul primește `nosniff`, sandbox și `attachment`, iar imaginea nu are `attachment` și are `nosniff`.
- Dacă un client, organizator sau marketing cere `/api/studio/creatie/apps` sau `/studio/creatie/index.html`, atunci poarta permite; dacă rolul „echipă” cere `/api/studio/creatie/apps`, atunci nu.

### 7.10 Grupul de teste „Creație QM”

- Dacă studioul cere catalogul, atunci `speak` are `cd_name` „Mic Drop” și `cd_cat` `video`.
- Dacă modelul răspunde cu `speak` și cu un id inventat, atunci se întoarce doar `speak` cu motivul dat și sursa `qm`.
- Dacă nu există cheie, atunci „scoate fundalul” dă sursa `cuvinte` și prima alegere `remove-bg`.
- Dacă s-au consumat 30 de întrebări, atunci a 31-a nu mai cheamă modelul și răspunde cu `cuvinte` și `limited` adevărat.
- Dacă textul e gol, atunci 400; dacă metoda e `GET`, atunci 405.

### 7.11 Grupul de teste „Adresa cadrului”

- Dacă omul e fan, atunci adresa este `/studio/creatie/index.html?cine=fan`; dacă e echipă cu unealta `speak`, `?cine=echipa#/app/speak`; cu o unealtă inexistentă sau cu text periculos, fără `#`; pentru un fan cu `face-swap`, fără `#`.

### 7.12 Grupul de teste „Creație: placa RunPod” (listare, corp, stare)

- Dacă catalogul de plăci este cel din 4.9, atunci lista fără centru de date este A40, A6000, 4090, H100 în această ordine, iar elementul A6000 este exact {`id` `NVIDIA RTX A6000`, `name` `RTX A6000`, `memory` 48, `price` 0.69, `availability` `LOW`}; cu `CA-MTL-1`: A6000, 4090, H100.
- Dacă se pornește un pod, atunci corpul are numele `cue-drop-creatie`, imaginea studioului, placa cu versiunea CUDA 13.0, portul `3000/http`, volumul global montat la `/workspace/freefield/models`, fără centre de date, iar mediul conține parola, `FREEFIELD_PACKS` `all` și `HF_TOKEN`.
- Dacă se formează cookie-ul podului, atunci are forma `ff_key=<64 cifre hexa>` și nu conține parola; adresa podului este `https://<id>-3000.proxy.runpod.net`.
- Dacă podul răspunde cu căi `/api/...`, atunci acestea se rescriu la `/api/studio/creatie/...`, iar `/apix` rămâne neatins.
- Dacă nu există pod, atunci starea e „fără pod”; dacă rulează și răspunde, atunci `ready` cu `gpu_name` `RTX A6000`, preț 0.69 și `since` creat; dacă rulează dar nu răspunde, atunci `starting`; un pod cu alt nume este ignorat.
- Dacă se pornește un pod pe o placă din listă, atunci cererea merge la RunPod cu autorizare cu cheia și starea e `starting`; a doua pornire dă „deja conectată”; o placă ne-liberă dă „nu e liberă”.
- Dacă se oprește, atunci se șterge doar podul nostru; fără cheia RunPod nu se cere nimic.

### 7.13 Grupul de teste „Creație tools” (nume, rang, căutare)

- Dacă se decorează catalogul, atunci `speak` are „Mic Drop”, nivel 0, categorie `video`; `remove-bg` are „Cutout”, nivel 2, `utility`; sunt 118 nume de scenă unice.
- Dacă o unealtă e `upscale` din secțiunea `image`, atunci categoria e `utility`; `music` din `audio` rămâne `audio`; nivelul lui `effects` e 0, al lui `dub` 1, al lui `mukbang` 3.
- Dacă se caută „vreau ca artistul să le spună fanilor un mesaj”, atunci prima e `speak`; „scoate fundalul din poză”: `remove-bg`; „fanul să danseze ca în clip”: `motion-transfer`; text gol: nimic.
- Dacă un fan caută „pune fața mea peste altcineva, schimbă fața”, atunci nicio unealtă de schimb nu apare.
- Dacă se construiește lista pentru model, atunci are 118 rânduri și conține linia cu `speak | Mic Drop`.
- Dacă modelul răspunde corect, atunci se păstrează ordinea și motivele; dacă răspunde cu id inventat, repetat sau (pentru fan) de schimb, atunci rămân doar cele valide, o dată fiecare; la refuz sau JSON stricat, listă goală; cererea cere „fără gândire”.

### 7.14 Grupul de teste „QM în consolă recomandă o unealtă Creație”

- Dacă proprietarul cere „vreau ca artistul să le spună fanilor un mesaj”, atunci prima alegere are id `speak`, numele „Mic Drop” și linkul `/consola/studio/fani?unealta=speak`, iar răspunsul rostit conține „Mic Drop”.
- Dacă cere un post de execuție, atunci unealta e refuzată; dacă nimic nu se potrivește („xyzzy”), atunci lista e goală și răspunsul spune asta.

### 7.15 Scenariul de browser 41 („Studio”), partea Creație

- Dacă fanul sau marketingul deschid studioul, atunci cadrul `fs-creatie` e vizibil; fanul vede exact 4 carduri de categorie și bara QM și nu vede nicio legătură „Synapse” sau comutator de mod; marketingul vede exact 2 carduri de mod și comutatorul.
- Dacă se cere căutarea cu „scoate fundalul din poză”, atunci răspunsul are sursa `cuvinte` și prima alegere `remove-bg`.
- Dacă nu există pod, atunci butonul plăcii spune „Placa video e oprită” și nicăieri în cadru nu apare cuvântul „freefield”.
- Dacă adresa are `?unealta=effects`, atunci cadrul se deschide pe unealta cu titlul „24 de efecte”; o rulare prin API dă 503 cu „nicio placă video”.
- Dacă fanul deschide Biblioteca, atunci vede „rămâne și după ce placa video se oprește” și lista lui de galerie este goală, cu `sees_all` fals; la citire nu apar erori de consolă sau de rețea ale studioului.
- Dacă un post al unui departament deschide `/consola/studio/fani?tab=aprobare`, atunci vede tot cadrul Creație cu 2 carduri de mod, galeria lui începe cu `dept:`, eticheta galeriei nu e „Galeria mea”, `face-swap` lipsește din catalog și rularea lui dă 403; starea plăcii arată `pod` nul și `can_generate` adevărat.

## 8. Prompt de construcție

> Construiește modulul 30 „Creație” al aplicației Cue Drop, de la zero, fără cod scris înainte de eveniment. Module existente: 01 (poarta și rolurile), 02 (magazia, colecția `creatie`), 03 (cadru, RO/EN), 04 (datele demo comune), 12 și 13 (posturi, departamente, șef de departament), 28 (pagina studioului fanului care ține cadrul). Citește întâi bazele ../02-stack-si-conventii.md, ../03-design.md, ../04-date.md, ../05-roluri-si-acces.md, ../06-integrari.md.
>
> Pași, în ordine:
> 1. Datele (secțiunea 4): colecția `creatie` cu cele patru tipuri de înregistrări (4.1 până la 4.3), stocarea privată `creatie` cu regulile din 4.7 (în memorie la teste), catalogul de 118 unelte cu numele de scenă, nivelurile, rangurile și categoriile din 4.4 și descrierile în română.
> 2. Domeniul (5.1): rulări și stări (CRE-15 până la CRE-18), decizia de oprire de 10 minute (CRE-22 până la CRE-24), galeria și vizibilitatea (CRE-10 până la CRE-14), cererile și delegatul (CRE-27, CRE-28), estimările (CRE-29), cine este cine (secțiunea 2).
> 3. Podul (CRE-01 până la CRE-04, 5.10): lista plăcilor, pornirea cu corpul din 5.10, starea, oprirea, cookie-urile pe persoană, memoria de 5 secunde.
> 4. Ruta „prinde-tot” `/api/studio/creatie/...` cu ordinea din 5.3, rutele din 5.2, răspunsurile offline (CRE-07), filtrul de unelte de schimb (CRE-09), răspunsurile cu antete sigure (CRE-06) și căutarea QM (CRE-30, 5.8).
> 5. Salvarea și trecerea de verificare (5.5, 5.6) și ruta cronului (5.11, CRE-32, CRE-33), plus programarea în fiecare minut.
> 6. Interfața (secțiunea 3): cadrul în `/frontrow/studio` (modulul 28) și în `/consola/studio/fani` (inclusiv varianta de post), apoi studioul `/studio/creatie/index.html` cu meniul (3.2), modurile (3.3), Spark (3.4, 3.5), formularul uneltei (3.6), butonul, banda și panoul plăcii (3.7), Biblioteca (3.8) și, opțional, Synapse (3.9). Textele RO și EN, exact ca în capitol.
> 7. Accesul prin poartă (CRE-34) și legătura cu QM din consolă (5.12).
>
> Reguli ferme: nu pornești niciodată placa din cod sau din cron; nu oprești niciodată podul în mijlocul unei rulări și nu înainte ca rezultatele reușite să fie salvate (cu excepția celor 3 eșecuri); parola podului și cheia RunPod nu ajung niciodată în browser sau în jurnale; fiecare persoană își vede doar istoricul ei pe pod; fanii nu văd uneltele de schimb și serverul le refuză; estimările vin doar din măsurători; nu există numere sau timpuri inventate; fără linii lungi de pauză în texte; diacritice cu virgulă (ș ț). Nu folosești `app/.data` ca magazie pentru teste.
>
> Scrie teste pentru fiecare linie din secțiunea 7, folosind datele din 4.9 (peste setul comun din modulul 04) și un pod și un RunPod simulate (în memorie, cu istoric pe vizitator). Gata înseamnă că toate testele trec și că scenariul de browser din 7.15 trece (fără cheie RunPod și fără pod).

## 9. Prioritate la demo

**Bonus.** Creație este spectaculos la prezentare (imagini, clipuri și sunet generate pe o placă video), dar depinde de o dependență externă (RunPod, un cont și bani pe oră) și de un pod care pornește în câteva minute; aplicația trebuie să se vândă și fără el. Fără pod, modulul rămâne util: catalogul, căutarea și exemplele lucrează, iar generarea spune clar că placa e oprită. De aceea nu intră în drumul critic.

| Nivel | Ce intră | Ore estimate cu AI |
|---|---|---|
| Minim | catalogul de 118 unelte cu numele de scenă și categoriile; cadrul în cele două pagini; Spark acasă cu categorii și căutarea de cuvinte; rutele offline (catalog, placă oprită, 503 la generare); accesul prin poartă; fără pod real | 6 până la 8 |
| Bun | Minim plus pornirea și oprirea reală a podului, butonul și banda, istoricul pe persoană, proxy-ul sigur, galeria salvată cu registrul de rulări, oprirea automată cu cron, galeria pe persoană și departament | 14 până la 18 |
| Complet | Bun plus cererile de pornire și delegatul, estimările din măsurători, căutarea cu modelul QM, uneltele de schimb pe rol, Biblioteca cu filtre, QM din consolă, Synapse (editor local), testele din secțiunea 7 și scenariul de browser | 26 până la 34 |
