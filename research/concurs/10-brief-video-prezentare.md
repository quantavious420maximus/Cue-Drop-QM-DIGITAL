# Brief video de prezentare · Cue Drop

Documentul complet pentru oricine face video-ul (agenție, freelancer sau unealtă). Se poate da ca atare.

## 1. Pe scurt
- **Produsul:** Cue Drop, un strat de inteligență artificială peste platforma de bilete a unui festival mare (Beach, Please!, NIBIRU, Costinești). Biletele rămân unde sunt. Cue Drop adaugă tot ce vine după cumpărare: operarea festivalului în timp real, organizarea oamenilor, relația cu fanii și conținutul.
- **Publicul video-ului:** juriul HACKSTAGE 2026 (oameni din industria entertainment-ului: organizatori, case de discuri, marketing), nu programatori.
- **Scopul:** juratul trebuie să înțeleagă, fără explicații tehnice, ce probleme reale ale unui festival rezolvă Cue Drop și cum arată asta în aplicație.
- **Durată:** 3–4 minute. **Limba:** română, cu subtitrări. **Format:** 16:9, 1080p, plus o variantă verticală scurtă, opțională.
- **Tonul:** clar, încrezător, profesionist. Mai aproape de un film de lansare de produs (Apple, Linear, Notion) decât de un teleshopping. O idee pe ecran la un moment dat.

## 2. Mesajul principal (o propoziție)
„Cue Drop pune un festival întreg într-un singur ecran: vezi ce se întâmplă, decizi, iar oamenii potriviți află pe telefon, în secunde.”

## 3. Problemele și soluțiile (miezul video-ului)
| Problema festivalului | Ce face Cue Drop | Unde se vede în aplicație |
|---|---|---|
| Informația trece prin stații radio și grupuri; nimeni nu vede tot | Event Control: tot festivalul pe o hartă, cu cifre în timp real (intrați, în incintă, zone, stocuri, probleme) | Event Control |
| Un bar rămâne fără stoc în plin concert | Vede scăderea dinainte („mai ține 79 de minute”) și trimite cererea de marfă dintr-un clic, pe telefonul omului responsabil | Cardul „Bar 6” → „Trimite marfă” → telefonul coordonatorului |
| Coadă de 2.000 de oameni la o poartă | Organizatorul îi spune asistentului AI (QM): „Trimite doi oameni de la securitate la intrarea de nord-vest.” Oamenii primesc ordinul și pornesc, vizibil pe hartă | QM, harta, telefonul agentului de pază |
| Publicul e în locul greșit când urcă headliner-ul | Procentele pe zone și prognoza arată unde se va strânge lumea; crowd control-ul se trimite dinainte | Taburile Sectoare, cursorul de timp |
| Incendiu, scandal, evacuare | Plan de evacuare pregătit; un clic, cu confirmare: căile de ieșire pe hartă și mesaj către toți participanții | Butonul Evacuare, căile roșii |
| Organizare uriașă: 12 direcții, 84 de departamente, 959 de posturi | Fiecare departament (de la Juridic la Curățenie) își vede doar partea lui; fiecare angajat primește sarcinile pe telefon | Structura, pagina angajatului pe telefon |
| Conținut scump, făcut prin agenții | Studio de creație in-house: imagini, video, voce generate pe GPU; uneltele sunt workflow-uri editabile, nod cu nod | Creație: Spark, Synapse |
| Reclamele cumpără vizualizări, dar nu fac pe nimeni să folosească o piesă | Frontrow: fanii primesc clipuri, le postează pe conturile lor și primesc puncte după vizualizări reale, pe care le schimbă pe premii. O piesă nouă ajunge în mii de clipuri din primele minute | Frontrow: panoul organizatorului, misiunile, clasamentul |

## 4. Structura recomandată (3:30–4:00)
1. **0:00–0:10 · Deschiderea:** o frază + imaginea care o dovedește: „Cue Drop pune un festival întreg într-un singur ecran.” Event Control apare pe ecran.
2. **0:10–0:30 · Contextul:** cât de mare e un festival (76.000 de oameni, 6 scene, 959 de posturi) și cât de fragmentată e informația azi.
3. **0:30–2:30 · Cinci momente problemă → soluție**, fiecare de 20–25 de secunde, cu aceeași structură: problema într-o frază, soluția arătată în aplicație, rezultatul vizibil. Ordinea: stoc, poartă (cu comanda vocală către QM), mulțime, evacuare, organizarea oamenilor.
4. **2:30–3:10 · Conținut și fani:** Creația (in-house), apoi Frontrow și argumentul „reclamele cumpără vizualizări, nu fani”.
5. **3:10–3:30 · Ce urmează:** aplicațiile mobile pentru angajați și fani (locație cu acord, Find My Friend, coada la bar), marcate clar ca „în dezvoltare”.
6. **3:30–3:45 · Final:** mesajul principal și logo-ul.

## 5. Ce e real și ce e plan
- **Funcționează și se poate filma:** tot din tabelul de la punctul 3, plus magazinul de bilete, biletul pe telefon și validarea la poartă.
- **Plan, de marcat „în dezvoltare”:** aplicațiile mobile native (azi sunt pagini web pentru telefon), Find My Friend, coada la bar pentru fani, check-in la întâlniri cu artiștii, conectarea automată a conturilor TikTok, Instagram și Facebook cu numărarea vizualizărilor, mesajul video al artistului generat pentru fiecare bilet (funcția există, dar clipul cere aprobare și generare).
- **Toate cifrele din aplicație sunt simulate** (demo). Pe ecran apare eticheta „date simulate”.
- **Fără nume reale de artiști, case de discuri sau mărci** (regulamentul HACKSTAGE, Art. 9.1).

## 6. Materiale gata de folosit
- **Aplicația live:** https://scena-demo.vercel.app (parola, separat).
- **Înregistrări de ecran** (1080p, 30 fps, fără sunet), pe scene: `CONCURS/video/scene/` (vezi README-ul de acolo). Conțin toate momentele din tabel.
- **Voce:** clona ElevenLabs a lui Andru (narator), plus o voce separată pentru QM. Fragmentele gata generate sunt în `CONCURS/video/voce/` și `voce/v4/`.
- **Răspunsurile reale ale QM:** `CONCURS/video/scene/qm-raspunsuri.json`.
- **Muzică:** două piese electronice de festival, generate pentru proiect: `CONCURS/video/muzica/`.
- **Design:** fundal #10171F, accent cyan #00B8EB, text #F2F5FA, roșu pentru probleme. Fonturi: Inter (text), Anton (titluri mari). Logo: „cue·drop”.
- **Ecranele în Figma**, toate cele 303: fișierul „Cue Drop UI (design pentru HACKSTAGE)”.

## 7. Ce să NU facă video-ul
- Să nu fie un tur de butoane. Fiecare clic arătat răspunde unei probleme.
- Să nu pună mai multe idei pe ecran deodată.
- Să nu promită ca existente funcțiile „în dezvoltare”.
- Să nu fie mai lung de 4 minute.
