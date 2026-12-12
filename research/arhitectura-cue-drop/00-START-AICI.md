# Cue Drop: arhitectura completă (START AICI)

Acest dosar descrie aplicația Cue Drop de la un capăt la altul, în cuvinte, astfel încât o echipă de 2 până la 6 oameni, ajutată de un asistent AI, să o poată construi de la zero într-o singură zi, fără niciun alt material.

Versiunea documentului: 1.0, 6 decembrie 2026. Sursa: aplicația demo existentă (cod, aproximativ 4.060 de teste automate, textele din interfață) și fișierul Figma al proiectului.

## 1. Ce este Cue Drop

Cue Drop este o platformă pentru organizarea unui festival de muzică, de la vânzarea biletelor până la seara de după concert. Are trei fețe:

1. **Consola organizatorului**, cu ecranul principal **Event Control**: harta festivalului (plată și 3D), problemele deschise, oamenii de pe teren, timpul (cursor, prognoză, redare), siguranța publicului și **QM**, asistentul care răspunde vorbit sau scris și execută comenzi (trimite oameni, cere marfă, face anunțuri, cu confirmare).
2. **Aplicațiile publicului**: magazinul de bilete, „Biletul meu”, sala de așteptare de la lansare și **Frontrow**, aplicația fanului cu misiuni, puncte, clasament, feed și magazin.
3. **Instrumentele pentru artiști și marketing**: Studio, Creație (imagine, video și audio generate pe un GPU închiriat), Jackpot UGC, campanii de clipuri, Bucla (de la clip la comandă), mesajul artistului (avatar video și voce) și telecomanda de pe telefon pentru prezentarea de pe scenă.

Toate datele sunt de demonstrație. Nimic nu se încasează, nimic nu pleacă din aplicație (niciun SMS, e-mail sau apel real), iar orice cifră simulată poartă o etichetă pe ecran.

## 2. Regulile evenimentului HACKSTAGE (obligatorii pentru oricine folosește acest dosar)

HACKSTAGE, București, 12 și 13 decembrie 2026. Construcția are loc pe 12 decembrie, între 10:00 și 22:00.

| Articol | Ce spune | Ce înseamnă pentru noi |
|---|---|---|
| Art. 5.2 | Este interzis codul scris de participanți înainte de eveniment, chiar dacă este open source. Sunt permise ideile, schițele și cercetarea preliminară. | Tot codul se scrie la eveniment, într-un depozit nou și gol. Acest dosar nu conține cod și nu trebuie să conțină cod. |
| Art. 5.3 | Este permis orice instrument AI. | Asistentul AI scrie codul la eveniment, pe baza promptului de construcție din fiecare modul. |
| Art. 5.3 | Bibliotecile și componentele folosite trebuie declarate. | Lista lor este în [02-stack-si-conventii.md](02-stack-si-conventii.md), secțiunea „Biblioteci de declarat”. Orice bibliotecă nouă adăugată la eveniment se trece acolo. |

**Regula de aur a dosarului:** aici se descrie comportamentul, datele (ca tabele), aspectul și testele, în cuvinte. Nu există TypeScript, fragmente de cod, funcții copiate, expresii regulate sau fișiere de configurare. Dacă cineva adaugă cod în acest dosar, dosarul nu mai poate fi adus la eveniment.

Ce **nu** se aduce la eveniment: depozitul vechi al aplicației, orice copie a lui, orice prototip, orice cod generat înainte de 12 decembrie.

## 3. Cum folosești dosarul

1. Citește acest fișier, apoi [90-ordine-de-constructie.md](90-ordine-de-constructie.md) ca să știi ce se construiește întâi și cine ce face.
2. Fiecare om din echipă citește fișierele de bază: [01-produs.md](01-produs.md), [02-stack-si-conventii.md](02-stack-si-conventii.md), [03-design.md](03-design.md), [04-date.md](04-date.md), [05-roluri-si-acces.md](05-roluri-si-acces.md), [06-integrari.md](06-integrari.md).
3. Pentru fiecare modul pe care îl primești: deschizi `module/NN-<nume>.md`, copiezi secțiunea 8 („Prompt de construcție”) în asistentul AI, împreună cu fișierele de bază pe care le numește, și verifici rezultatul cu secțiunea 7 („Criterii de acceptare”).
4. Când un modul depinde de altul, dependența este numită explicit în fișierul lui. Nu începe un modul înainte ca dependențele lui marcate „obligatoriu” să meargă.

### Secțiunile fiecărui modul (aceeași ordine peste tot)

| Nr. | Secțiune | Ce conține |
|---|---|---|
| 1 | Scop | Ce problemă rezolvă și ce **nu** face (non-scopuri). |
| 2 | Cine îl folosește | Rolurile, cu trimitere la [05-roluri-si-acces.md](05-roluri-si-acces.md). |
| 3 | Ecrane | Legătura Figma și, pentru fiecare element: textul exact în română, poziția, ce face un clic, stările (gol, încărcare, eroare, telefon). |
| 4 | Date | Entitățile citite și scrise, cu trimitere la [04-date.md](04-date.md). |
| 5 | Reguli | Reguli numerotate cu coduri stabile (de exemplu `QM-07`), la care trimit testele și promptul. |
| 6 | Integrări și cazuri limită | Serviciile externe și ce se întâmplă când lipsesc sau greșesc. |
| 7 | Criterii de acceptare | Propoziții „Dacă …, atunci …”, derivate din testele aplicației existente. |
| 8 | Prompt de construcție | Text gata de lipit în asistentul AI. |
| 9 | Prioritate la demo | Obligatoriu, important sau bonus. |

Când un modul și [05-roluri-si-acces.md](05-roluri-si-acces.md) spun lucruri diferite despre cine are acces la o pagină sau o rută, are prioritate fișierul 05 (verificat pe codul porții). Diferențele găsite sunt în secțiunea 8 a fișierului 05.

Limbajul cerințelor: „trebuie” înseamnă obligatoriu, „nu trebuie” înseamnă interzis, „poate” înseamnă opțional. Textele dintre ghilimele „ ” sunt texte de interfață și se copiază literă cu literă.

## 4. Harta modulelor

Ordinea din tabel este ordinea recomandată de construcție (temelia întâi). Prioritatea: **obligatoriu** (fără el demonstrația nu stă în picioare), **important** (face demonstrația convingătoare), **bonus** (doar dacă rămâne timp).

| NN | Modul | Fișier | Cine îl folosește | Prioritate | Depinde de |
|---|---|---|---|---|---|
| 01 | Poarta cu parolă, roluri, coduri QR, siguranța site-ului | [module/01-poarta-roluri-qr.md](module/01-poarta-roluri-qr.md) | toți | obligatoriu | nimic |
| 02 | Magazia de date și gemenul digital (stocare, jurnal de evenimente, API) | [module/02-magazie-date.md](module/02-magazie-date.md) | toate modulele | obligatoriu | nimic |
| 03 | Cadrul aplicației: aspect, meniu, RO/EN, turul ghidat | [module/03-cadru-limba-tur.md](module/03-cadru-limba-tur.md) | toți | obligatoriu | 01 |
| 04 | Start, ghid de testare și „Pornește de la zero” | [module/04-start-reset.md](module/04-start-reset.md) | proprietar, organizator | obligatoriu | 01, 02 |
| 05 | Evenimente și linkuri de invitație | [module/05-evenimente.md](module/05-evenimente.md) | proprietar, organizator | important | 01, 02, 03 |
| 06 | Structura evenimentului, harta plată, constructorul de organigramă, registrul deciziilor | [module/06-structura-decizii.md](module/06-structura-decizii.md) | organizator, proprietar | obligatoriu | 05 |
| 07 | Harta 3D | [module/07-harta-3d.md](module/07-harta-3d.md) | organizator, proprietar | bonus | 06, 08 |
| 08 | Event Control (nucleu, timp, prognoză, Simulare/Live) | [module/08-event-control.md](module/08-event-control.md) | organizator, proprietar, post | obligatoriu | 02, 06 |
| 09 | Consola: „Ce arde azi”, Creierul, privire generală | [module/09-consola-semnale-creier.md](module/09-consola-semnale-creier.md) | organizator, proprietar | important | 08 |
| 10 | QM, asistentul vocal și scris | [module/10-qm.md](module/10-qm.md) | proprietar, organizator, post | obligatoriu | 02, 08, 11, 12 |
| 11 | Mesaje, predări și jurnal | [module/11-mesaje-jurnal.md](module/11-mesaje-jurnal.md) | organizator, echipă, post | important | 02, 12 |
| 12 | Oameni și acces (posturi, invitații, dosarul persoanei) | [module/12-oameni.md](module/12-oameni.md) | organizator, proprietar | obligatoriu | 02, 05 |
| 13 | Departamente și arborele echipei | [module/13-departamente-echipa.md](module/13-departamente-echipa.md) | echipă, organizator | important | 06, 12 |
| 14 | Acreditări, poarta de acces și oamenii de pe teren (`/eu`) | [module/14-acreditari-poarta-teren.md](module/14-acreditari-poarta-teren.md) | organizator, post, echipă | obligatoriu | 06, 12, 24 |
| 15 | Firme și contracte | [module/15-firme-contracte.md](module/15-firme-contracte.md) | organizator, proprietar | important | 12 |
| 16 | Facturi, bugete, stoc și salarizare | [module/16-facturi-bugete-stoc-salarizare.md](module/16-facturi-bugete-stoc-salarizare.md) | organizator, proprietar | bonus | 15 |
| 17 | Venituri, parteneri și raportul de după eveniment | [module/17-venituri-parteneri-raport.md](module/17-venituri-parteneri-raport.md) | organizator, proprietar | important | 02, 08, 24 |
| 18 | Juridic (regulamente, contradicții) | [module/18-juridic.md](module/18-juridic.md) | organizator, proprietar | bonus | 15 |
| 19 | Logistică și program | [module/19-logistica-program.md](module/19-logistica-program.md) | organizator, echipă, client | important | 06, 08 |
| 20 | Recomandări și suport | [module/20-recomandari-suport.md](module/20-recomandari-suport.md) | organizator, client | bonus | 18, 19 |
| 21 | Siguranța publicului (evacuare, praguri de densitate, jurnal de incident) | [module/21-siguranta-publicului.md](module/21-siguranta-publicului.md) | organizator, post, artist | important | 08 |
| 22 | Integrare și ingestie de date live | [module/22-integrare-ingestie.md](module/22-integrare-ingestie.md) | proprietar, organizator | important | 02, 08 |
| 23 | Lansare cu coadă și anti-fraudă | [module/23-lansare-anti-frauda.md](module/23-lansare-anti-frauda.md) | client, organizator | important | 05, 24 |
| 24 | Magazin de bilete, coș și plată simulată | [module/24-magazin-cos-plata.md](module/24-magazin-cos-plata.md) | client | obligatoriu | 01, 02 |
| 25 | Biletul meu și locația cu acord | [module/25-bilet-locatie.md](module/25-bilet-locatie.md) | client | important | 24 |
| 26 | Frontrow: contul fanului, misiuni, panoul organizatorului | [module/26-frontrow-nucleu.md](module/26-frontrow-nucleu.md) | client (fan), organizator | important | 24 |
| 27 | Frontrow: feed, clasament, magazin | [module/27-frontrow-feed-shop.md](module/27-frontrow-feed-shop.md) | client (fan) | bonus | 26 |
| 28 | Frontrow: studioul fanului | [module/28-frontrow-studio-fani.md](module/28-frontrow-studio-fani.md) | client (fan), marketing | bonus | 26, 32 |
| 29 | Studio pentru artiști | [module/29-studio-artisti.md](module/29-studio-artisti.md) | artist, marketing, organizator | important | 01, 02 |
| 30 | Creație (imagine, video, audio pe GPU) | [module/30-creatie.md](module/30-creatie.md) | artist, marketing | bonus | 29 |
| 31 | Jackpot UGC și montajul în browser | [module/31-jackpot-ugc.md](module/31-jackpot-ugc.md) | marketing, artist | bonus | 29, 30 |
| 32 | Campanii de clipuri (Top 10) | [module/32-campanii-clipuri.md](module/32-campanii-clipuri.md) | client (fan), marketing, organizator | bonus | 26 |
| 33 | Bucla: de la clip la comandă | [module/33-bucla.md](module/33-bucla.md) | marketing, organizator | important | 24, 32 |
| 34 | Telecomanda de pe telefon și ecranul de scenă | [module/34-telecomanda.md](module/34-telecomanda.md) | proprietar | important | 10, 35, 36 |
| 35 | Mesajul artistului (avatar video și voce) | [module/35-mesaj-artist.md](module/35-mesaj-artist.md) | artist, organizator | bonus | 29 |
| 36 | Prezentare pe ecrane (slide-uri) | [module/36-prezentare-ecrane.md](module/36-prezentare-ecrane.md) | organizator | important | 02, 08 |
| 37 | Regie și scenarii demo | [module/37-regie-scenarii.md](module/37-regie-scenarii.md) | proprietar, organizator | obligatoriu | 02, 08, 10 |

Numărătoare: 11 module obligatorii, 16 importante, 10 bonus. Un demo minim convingător cere cele 11 obligatorii; cu o echipă de 4 oameni se ajunge realist și la jumătate din cele importante. Planul pe ore este în [90-ordine-de-constructie.md](90-ordine-de-constructie.md).

## 5. Diagrama de ansamblu

Diagrama arată cine folosește aplicația, straturile ei și serviciile externe. Detaliile sunt în [02-stack-si-conventii.md](02-stack-si-conventii.md) și [06-integrari.md](06-integrari.md).

```mermaid
flowchart LR
  subgraph Utilizatori
    P[Proprietar]
    O[Organizator]
    T[Om de pe teren / post]
    C[Fan / client]
    A[Artist]
    M[Marketing]
  end
  subgraph Aplicatia["Aplicația Cue Drop (Next.js pe Vercel)"]
    G[Poarta cu parolă și roluri]
    UI[Pagini RO / EN]
    API[API: GraphQL, QM, ingestie, prezentare, regie]
    D[Domeniu: reguli pure, ceasul festivalului]
    S[(Magazia: un document versionat plus jurnal)]
  end
  subgraph Externe["Servicii externe"]
    CL[Anthropic Claude]
    EL[ElevenLabs]
    HG[HeyGen]
    RP[RunPod GPU]
    SB[(Supabase)]
    YT[YouTube Data API]
  end
  P & O & T & C & A & M --> G --> UI --> API --> D --> S
  S --- SB
  API --> CL
  API --> EL
  API --> HG
  API --> RP
  API --> YT
  EM[Emițătorul demo / sisteme reale] -->|evenimente| API
```


## 6. Lista completă a fișierelor

| Fișier | Conținut |
|---|---|
| `00-START-AICI.md` | acest fișier |
| `01-produs.md` | scopul, utilizatorii, rolurile pe scurt, glosarul |
| `02-stack-si-conventii.md` | tehnologiile, structura proiectului în cuvinte, RO/EN, testarea, bibliotecile de declarat |
| `03-design.md` | culori, fonturi, componente, legături Figma |
| `04-date.md` | toate entitățile, câmpurile, relațiile, regulile datelor demo |
| `05-roluri-si-acces.md` | matricea completă de permisiuni |
| `06-integrari.md` | Claude, GPU-ul RunPod, HeyGen, ElevenLabs, Supabase, Vercel: ce face fiecare, numele variabilelor de mediu |
| `module/NN-*.md` | câte un fișier pe modul, vezi tabelul de mai sus |
| `90-ordine-de-constructie.md` | faze, ce întâi, împărțirea muncii pe 12 ore |
| `91-intrebari-deschise.md` | ce lasă aplicația de referință nehotărât, pe module, și deciziile deja luate |
| `arhitectura-cue-drop.pdf` | tot dosarul într-un singur PDF, cu cuprins și diagrame |

## 7. Ce nu este acest dosar

- Nu este o copie a aplicației și nu conține cod.
- Nu conține chei, parole sau valori de configurare. Variabilele de mediu sunt doar numite.
- Nu promite cifre reale: orice număr de vânzări, public sau bani din aplicație este simulat și trebuie etichetat ca atare.
- Nu descrie magazinul oficial al vreunui festival real. Numele scenelor și catalogul sunt folosite doar ca date de test.
