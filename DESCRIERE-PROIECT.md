# Cue Drop · Descrierea proiectului

**Echipa:** QM Digital · Andru Botezatu (căpitan de echipă), Luca Georgescu
**Eveniment:** HACKSTAGE AI 2026, București, 12 și 13 decembrie 2026
**Document:** descrierea produsului pe care îl construim la eveniment

---

## 1. Pe scurt

Cue Drop este o platformă de operare pentru un festival de muzică mare: zeci de mii de oameni pe zi, mai multe scene, câteva zile. Ține într-un singur loc trei lucruri care la un festival real stau în zeci de unelte separate: operațiunile din timpul festivalului, relația cu publicul și conținutul artiștilor.

În centrul ei este **Event Control**, camera de control a organizatorului. Pe hartă se văd aglomerația, cozile, stocurile și problemele deschise. **QM**, asistentul operațional, răspunde vorbit sau scris și execută comenzi după confirmare: trimite oameni, cere marfă, face anunțuri.

## 2. Problema

La un festival, informația despre o problemă (o coadă la poartă, un bar fără bere, un incident) trece prin stații radio, grupuri de chat și oameni care nu știu cine hotărăște. Deciziile se iau din mers și rar rămân scrise undeva.

Publicul are aceeași problemă, din partea cealaltă. Un bilet vine cu termene, taxe și opțiuni pe care cumpărătorul trebuie să le afle singur, iar documentele oficiale se contrazic uneori între ele. Cercetarea noastră a găsit exemple concrete, cu sursele lor (vezi `research/rapoarte/RAPORT-HACKSTAGE.md`).

## 3. Soluția: un drum scurt de la semnal la decizie

Cue Drop arată un drum scurt și verificabil:

1. un **semnal** apare pe hartă;
2. organizatorul pune o **întrebare**, vocal sau scris;
3. QM dă un **răspuns cu cifre** calculate din date, nu inventate;
4. **decizia** se înregistrează pe numele cuiva, cu motivul ei;
5. **oamenii trimiși** se văd mergând pe hartă, iar cererea lor își schimbă starea până la încheiere.

## 4. Cele trei fețe ale platformei

| Față | Ce conține | Cine o folosește |
|---|---|---|
| **Consola organizatorului** | Event Control (harta plată și 3D, problemele, oamenii de pe teren, cursorul de timp, prognoza, siguranța publicului), structura evenimentului și registrul deciziilor, oamenii și acreditările, banii, logistica, juridicul | organizatorul, proprietarul, oamenii de pe teren |
| **Aplicațiile publicului** | magazinul de bilete, „Biletul meu”, sala de așteptare la lansare cu apărare împotriva boților și **Frontrow**, aplicația fanului cu misiuni, puncte, clasament, feed și magazin | fanii |
| **Instrumentele pentru artiști și marketing** | Studio, Creație (imagine, video și audio generate pe un GPU închiriat), campanii de clipuri cu clasament, Bucla (un clip urmărit până la comandă), mesajul video al artistului | artiștii, echipa de marketing |

## 5. Utilizatorii

| Utilizator | Ce vrea de la Cue Drop |
|---|---|
| Proprietarul | să arate totul, să pornească de la zero și să conducă scenariile demonstrației |
| Organizatorul | să vadă ce arde, să hotărască, să trimită oameni, să țină banii și contractele în ordine |
| Omul de pe teren | să știe unde trebuie să fie, să primească cereri și să raporteze |
| Fanul | să cumpere, să-și vadă biletul, să intre la festival și să facă misiuni |
| Artistul | să-și facă materialele și să trimită un mesaj fanilor |
| Marketingul | clipuri, campanii, Creație și Bucla |

Fiecare rol intră pe drumul lui (parolă, link semnat sau cod QR) și vede doar ce îi este permis.

## 6. Demonstrația

Firul poveștii pe care îl arătăm juriului:

1. Un fan cumpără un bilet și își vede „Biletul meu”.
2. La poartă, biletul este scanat.
3. Organizatorul creează un eveniment nou dintr-un șablon de organigramă și invită oameni.
4. Event Control pe tot ecranul: harta, problemele, cursorul de timp.
5. Organizatorul întreabă vocal „Ce probleme avem?”, apoi cere „Trimite doi oameni de la securitate la poarta de nord-vest”. Oamenii se văd mergând pe hartă.
6. Un artist trimite un mesaj video, iar fanii îl văd pe bilet.
7. Clipurile fanilor intră în clasament, iar un link urmărit duce la o comandă (Bucla).
8. În Frontrow, organizatorul aprobă ce publică fanii.

## 7. Arhitectura

O singură aplicație Next.js, împărțită pe straturi: paginile nu conțin reguli de business, domeniul este format din funcții pure, iar toate datele stau într-o magazie versionată, cu jurnal de evenimente.

```mermaid
flowchart LR
  subgraph Utilizatori
    P[Proprietar]
    O[Organizator]
    T[Om de pe teren]
    C[Fan]
    A[Artist]
    M[Marketing]
  end
  subgraph Aplicatia["Cue Drop (Next.js pe Vercel)"]
    G[Poarta cu parolă și roluri]
    UI[Pagini RO / EN]
    API[API: GraphQL, QM, ingestie, prezentare, regie]
    D[Domeniu: reguli pure, ceasul festivalului]
    S[(Magazia: document versionat și jurnal)]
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
```

| Serviciu | Rol în Cue Drop |
|---|---|
| Anthropic Claude | asistentul QM, rezumatele, citirea documentelor juridice, clasificarea întrebărilor de suport |
| ElevenLabs | vocea lui QM și transcrierea vorbirii |
| HeyGen | mesajul video al artistului |
| RunPod | placa video pe care rulează Creația |
| Supabase | datele aplicației, evenimentele live și fișierele |
| YouTube Data API | cifrele reale ale clipurilor din campanii |

Fiecare serviciu extern este opțional: dacă lipsește, pagina spune clar ce nu funcționează, iar restul aplicației merge mai departe.

## 8. Planul de construcție

Specificația are **37 de module**: 11 obligatorii, 16 importante și 10 bonus. Un demo convingător cere cele 11 obligatorii:

| Nr. | Modul obligatoriu |
|---|---|
| 01 | Poarta cu parolă, roluri, coduri QR, siguranța site-ului |
| 02 | Magazia de date și gemenul digital |
| 03 | Cadrul aplicației: aspect, meniu, RO/EN, turul ghidat |
| 04 | Start, ghid de testare și „Pornește de la zero” |
| 06 | Structura evenimentului, harta plată, organigrama, registrul deciziilor |
| 08 | Event Control: nucleu, timp, prognoză, Simulare/Live |
| 10 | QM, asistentul vocal și scris |
| 12 | Oameni și acces |
| 14 | Acreditări, poarta de acces și oamenii de pe teren |
| 24 | Magazin de bilete, coș și plată simulată |
| 37 | Regie și scenarii demo |

Ordinea de lucru: fundația UI (tokenii de design, componentele, cadrul, limba, rutele goale), apoi modulele 01 și 02, apoi celelalte obligatorii, în ordinea din `research/arhitectura-cue-drop/90-ordine-de-constructie.md`. Modulele importante și bonus urmează cât permite timpul.

## 9. Principiile proiectului

- **Date de demonstrație, calcule reale.** Datele sunt inventate, dar clasamentele, scorurile, prognozele și răspunsurile lui QM se calculează pe loc din ele.
- **Nicio cifră inventată pe ecran.** O valoare care lipsește apare ca „–” și se citește „n/a”.
- **Nimic real nu pleacă din aplicație.** Nu se încasează bani și nu se trimit SMS-uri, e-mailuri sau apeluri.
- **Confirmare înainte de acțiune.** QM execută o comandă doar după ce un om o confirmă, iar decizia rămâne în registru.
- **Bilingv și accesibil.** Interfața este în română și engleză, cu contrast verificat, focus vizibil și ținte de atingere potrivite pentru telefon.
- **Conform regulamentului.** Tot codul se scrie la eveniment, iar bibliotecile și serviciile se declară în README.

## 10. Pe ce ne sprijinim

Am pregătit, înainte de eveniment, doar idei și cercetare, cum permite Art. 5.2:

- **raportul de cercetare** despre organizatori, industrie și problemele reale ale festivalurilor, cu fiecare afirmație marcată după cât de bine e dovedită (`research/rapoarte/`, `research/cercetare/`);
- **dosarul de arhitectură**, care descrie în cuvinte, fără cod, fiecare modul: ecranele, textele exacte în română și engleză, regulile, datele și criteriile de acceptare (`research/arhitectura-cue-drop/`);
- **designul** din Figma și sistemul vizual „Titanium Dark” (`research/arhitectura-cue-drop/03-design.md`, `research/brand/`);
- **organigrama festivalului demo**, cu 12 direcții, 84 de departamente și 959 de posturi (`research/cercetare/data/`);
- **scenariile de prezentare** și pregătirea demonstrației (`research/concurs/`, `research/docs-hackstage/`).

## 11. Ce nu este Cue Drop

- Nu este magazinul oficial al vreunui festival real.
- Nu este o rețea socială: feedul Frontrow trimite spre postări de pe TikTok, Instagram și YouTube.
- Nu procesează plăți reale, nu trimite mesaje reale și nu urmărește persoane.
