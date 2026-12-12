# Repetiție și plan B, pentru sâmbătă 12 decembrie 2026

Ghid de lucru pentru tine, scris simplu. Rezultă din repetiția automată `e2e/29-repetitie.spec.ts`, rulată pe laptop, cu aplicația construită și fără internet. Siteul online (`scena-demo.vercel.app`) **nu a fost încercat aici**: partea online a repetiției o faci tu sau altcineva.

**Cum citești semnele**
- **[DOAR TU]**: nu pot verifica de pe acest calculator, trebuie să verifici cu mâna (microfon, voce reală, chei reale, ce vezi pe ecranul sălii).
- **[ONLINE]**: are nevoie de siteul online; nu l-am deschis, nu l-am testat.
- Fără semn: s-a încercat pe laptop, pe planul B, fără internet.

---

## Seara dinainte

- **Laptopul** [DOAR TU]: încărcat, la priză, cu actualizările automate oprite, cu sunetul la nivelul sălii.
- **Planul B pregătit**: în Terminal, în folderul `app`, rulezi `npm run build` o dată, apoi `npm run scena:plan-b`. Aștepți până scrie „PLAN B is up” și o adresă (`http://localhost:4410`). Intri cu parola, deschizi Event Control, vezi că merge. Apoi Ctrl+C în Terminal.
- **Parola** : trebuie să existe fișierul `app/.secrets/SCENA_PASSWORD` (aceeași parolă ca online, cea din `app/PAROLA-DEMO.txt`). Nu îl deschide pe ecran.
- **Datele planului B**: pornește cu `seed`, adică exact ce dă „Pornește de la zero”. Dacă vrei alt punct de plecare, pornești planul B, pui datele cum le vrei, apoi într-un al doilea Terminal rulezi `npm run scena:plan-b -- save final`. De acum încolo pornești cu `npm run scena:plan-b -- --snapshot final`. Fiecare pornire face o copie nouă; ce faci pe scenă nu strică instantaneul.
- **Repetiția completă pe online** [ONLINE]: parcurge „Mersul pe scenă” de mai jos pe siteul online, o dată, cu cronometrul. Notează ce e peste 8 secunde.
- **Cheile** [ONLINE] [DOAR TU]: în „Starea scenei” (online) Model (Anthropic) și Voce (ElevenLabs) trebuie să spună „cheie setată”. Dacă una spune „cheie lipsă”, QM răspunde din reguli și vocea e a browserului: merge, dar fără vocea frumoasă.
- **Microfonul și vocea** [DOAR TU]: spune o frază lui QM cu microfonul, ascultă răspunsul pe boxele sălii sau pe căști. Aici nu s-a auzit nimic, de ochii laptopului nu a vorbit nimeni.

## O oră înainte

- **Internetul** [DOAR TU]: deschide o pagină oarecare și un site online; ai și hotspot de la telefon pregătit, cu parola știută.
- **Siteul online** [ONLINE]: deschide-l, intră cu parola, deschide „Starea scenei”. Trebuie să fie **verde** („Totul merge”).
- **Planul B pornit în fundal**: în Terminal rulezi `npm run scena:plan-b` și îl lași deschis într-o fereastră ascunsă. Costă nimic, și treci la el în sub un minut dacă trebuie.
- **Mersul scurt** [ONLINE]: o singură întrebare lui QM, una singură; vezi că răspunde în câteva secunde.
- **Ecranul sălii** [DOAR TU]: rezoluția, oglindirea, luminozitatea; dacă harta 3D se mișcă greu, vezi mai jos „Harta e lentă”.

## Cinci minute înainte

1. **Deschide**: siteul online, cu parola. Filele pe care le vei folosi: „Prezentare în 5 minute” (pagina de start), Event Control, Regie.
2. **„Starea scenei” trebuie să fie verde** (Regie, legătura „Starea scenei”). Verifică rând cu rând:
   - **Unde sunt păstrate datele**: „Supabase” online, „Fișier pe acest calculator” pe planul B.
   - **Model (Anthropic)** și **Voce (ElevenLabs)**: „cheie setată” online. Pe planul B: „cheie lipsă” (e normal).
   - **Comutatoare active**: „niciunul”. Dacă scrie altceva, ai lăsat un comutator pornit de la repetiție: oprește-l din Regie.
   - **Copiile de siguranță**: o copie recentă dacă ai făcut „Pornește de la zero” la repetiție.
3. **Ceasul** (vezi mai jos „Ceasul: ce vezi sâmbătă la 14:00”): pe ora reală, ecranele arată cu 2 ore mai puțin decât Bucureștiul și nu cântă nimeni. **Mută „Ceas demo”** din Event Control (de exemplu joi 9 iulie, 17:30) înainte de a porni emițătorul.
4. **Pornește emițătorul de evenimente**: Regie, „Pornește emițătorul”. Lasă **fila Regie deschisă**: emițătorul bate doar cât timp pagina e deschisă. Dacă o închizi, evenimentele se opresc.
5. **O întrebare lui QM** în Event Control: răspunde în câteva secunde (pe laptop, 1 până la 2 secunde fără cheie).

## Mersul pe scenă, cu timpii

Timpii sunt de la repetiția automată, pe laptop, fără internet, cu cardul grafic al Mac-ului. Regula: sub 8 secunde pentru o pagină sau o acțiune, sub 12 pentru răspunsul lui QM. **Nicio treaptă nu a depășit.** Online adaugă internetul tău: aceiași pași măsoară-i tu [ONLINE].

| Pasul | Cât a durat |
|---|---|
| Intri cu parola | 1 s |
| Turul „Prezentare în 5 minute”, fiecare din cei 14 pași | sub 1 s fiecare |
| QM, întrebarea pregătită din tur („Ce probleme avem?”) | 1 s |
| Event Control se deschide | 1 s |
| QM: o întrebare și două comenzi într-un mesaj | 1 până la 2 s |
| „Da” pentru cele două comenzi | sub 1 s |
| Oamenii pleacă de la posturi pe hartă | 3 până la 4 s |
| Camera simulată (după ce muți Ceas demo): întrebarea și propunerea | 1 s |
| „Da” pentru propunere | sub 1 s |
| Magazin: bilet cumpărat până la comandă | 3 s |
| Integrare: comanda sosește (emițătorul pornit) | 3 s |
| Butonul de trecere în Scena, de pe pagina comenzii | 2 s |
| Un comutator de urgență: pornit, pagina merge, oprit | 1 s, 2 s, sub 1 s |
| „Pornește de la zero” (cu cele două confirmări) | 2 s |
| „Adu înapoi” | 2 s |

**Ordinea**
1. Pagina de start, parola, „Prezentare în 5 minute”. Treci prin cei 14 pași cu „Înainte”. La pasul cu QM, apeși Enter pe întrebarea pregătită.
2. Event Control. Îi spui lui QM, într-o frază: „trimite o echipă la barul numărul 6, și o echipă care să aprovizioneze stocul la blocul sanitar numărul 5, și spune-mi cine se ocupă de lumini la scena Beach, Please”. QM răspunde la întrebare și cere o confirmare pentru cele două comenzi. Apeși butonul „Da, confirm”. Oamenii pleacă de pe posturi și se văd mergând pe hartă (cercurile goale rămân la posturile lor).
3. Camera: spui „rechemă oamenii”, muți „Ceas demo” pe joi 9 iulie, ora 17:30, întrebi „cât de aglomerat e la intrarea de nord-vest”. QM „deschide” o cameră simulată (eticheta „simulated camera” sau „cameră simulată”) și **propune**, nu trimite: apeși „Da, confirm” sau „Nu”. După aceea pui ceasul înapoi pe „Ora reală”.
4. Integrare: Regie, emițătorul pornit, fila deschisă; într-o altă filă cumperi un bilet din magazin; pe „Cum se leagă” (Integrare) numărul de evenimente primite crește în câteva secunde.
5. De pe pagina comenzii apeși „Intră în Scena din contul platformei (simulat)”: ajungi la biletul tău, ca client. Tu rămâi proprietar: Regie se deschide la fel.
6. Comutatoarele de urgență (Regie): fiecare se poate porni și opri, iar pagina rămâne folosibilă. Pe unul îl poți arăta juriului: „Fără model (Claude)”, QM răspunde din reguli și scrie că răspunsul vine fără model.
7. La sfârșit, dacă vrei să arăți siguranța datelor: „Pornește de la zero” (două confirmări), apoi „Adu înapoi”: datele revin din copia de dinainte.

## Ceasul: ce vezi sâmbătă la 14:00

**Adevărul, măsurat** (calculat cu ora de 12 decembrie 2026, 12:00 UTC, adică 14:00 în București, cu setările de acum):

- **Ce arată ecranele Live** (Event Control, programul zilei, QM, casa departamentului): ceasul scenei citește ora UTC ca și cum ar fi ora de pe perete. Deci pe ecran scrie **12:00**, nu 14:00. Iarna e cu **2 ore în urmă**, vara cu 3. Decalajul e același toată ziua: la 18:30 în București, ecranul arată 16:30.
- **Programul zilei**: programul public are doar cele cinci zile din iulie 2026. În afara lor, aplicația reia una dintre ele, alta în fiecare zi; pe 12 decembrie reia **duminică 12 iulie**. La ora de pe ecran (12:00) **nu cântă nimeni**: următoarele sunt la 17:00 (Essence Stage), 18:00 (Beach, Please! Stage) și 20:00 (Nibiru Arena). QM răspunde la „cine cântă acum” cu „nobody is playing right now”.
- **Porțile**: intervalul demo e 14:00 până la 06:00. Pe ecran, la 12:00, sunt **închise**; se deschid abia când ecranul ajunge la 14:00, adică la 16:00 în București.
- **Salutul lui QM**: „Good afternoon” între 12:00 și 18:00 ale ecranului, deci la 14:00 în București merge; înainte de 14:00 în București ar spune „Good morning”.
- **Pagina „Starea scenei”** spune acum într-o propoziție exact asta („Ceasul de pe ecranele Live”), cu cele două ore și diferența, și se schimbă dacă ceasul e mutat sau oprit.

**Ce setare o face să arate bine.** Nu există o setare pe Regie pentru ceas (Regie are doar comutatorul „Ceasul simulării oprit”, care îl oprește pe loc). Setarea e în **Event Control, la „Program”, „Ceas demo”**: alegi o zi din program și o oră.
- **Ca ecranul să arate ora din sală**: alege „Duminică 12 iulie” (e ziua pe care o reia oricum) și ora de acum din București, de exemplu 14:00. Ceasul curge mai departe în același ritm cu ora reală, deci rămâne potrivit.
- **Ca juriul să vadă mulțimea, setul și camerele**: alege **joi 9 iulie, 17:30** (coada de la intrarea de nord-vest e peste prag, QM propune stewarzi). Pe ora reală harta e liniștită.
- „Ora reală” îl pune la loc.

Recomandare: mută „Ceas demo” **înainte** de a porni emițătorul de evenimente; dacă muți ceasul după, emițătorul începe o rundă nouă și ce a trimis înainte nu mai contează pe ecrane.

## Dacă ceva nu merge (câte o linie)

- **Internetul a căzut**: treci la planul B (mai jos). Dacă ai hotspot, încearcă întâi hotspotul, 20 de secunde.
- **Claude răspunde lent**: Regie, comutatorul „Fără model (Claude)”, „Activează”: QM răspunde pe loc din reguli și scrie asta pe ecran.
- **Vocea nu se aude**: Regie, „Fără vocea ElevenLabs”, „Activează”: vorbește vocea browserului. Dacă nici ea nu se aude, verifică sunetul laptopului și ieșirea (boxele sălii) [DOAR TU].
- **Pagina e goală sau nu se încarcă**: reîncarcă o dată; dacă rămâne goală, deschide „Starea scenei”; dacă nici ea nu se deschide, treci la planul B.
- **Datele arată ciudat**: Regie, „Adu înapoi” aduce copia de dinainte de ultimul „Pornește de la zero”; dacă nu ai făcut unul, „Pornește de la zero” pune datele de început. Fii sigur că vrei asta: ce ai făcut între timp se pierde (de aceea și există „Adu înapoi”).
- **Harta e lentă** (pe un laptop fără placă grafică sau pe un ecran remote): în setările sistemului bifează „Reduce motion”: harta devine plată și răspunde instant. Pe laptopul de aici, harta 3D răspunde repede; pe un calculator fără accelerare grafică poate dura peste 10 secunde [DOAR TU].
- **QM spune „Prea multe cereri”**: limita e de 60 de întrebări la 10 minute pentru tine (30 pentru ceilalți) și nu există un buton care să o golească. Nu număra cu repetițiile: lasă o pauză de 10 minute înainte de scenă. Dacă o atingi totuși, planul B are contoarele lui, pornite de la zero.

## Trecerea la planul B, în sub un minut

1. Fereastra Terminal cu `npm run scena:plan-b` e deja deschisă (de la „o oră înainte”). Dacă nu, în folderul `app`: `npm run scena:plan-b`. Pornește în aproximativ 5 secunde.
2. În browser deschizi **`http://localhost:4410`**, intri cu aceeași parolă și deschizi Event Control. Gata.
3. Spui juriului, într-o frază: „arătăm copia locală, aceeași aplicație”.

**Ce vede juriul diferit**
- Adresa din bară e `localhost:4410`, nu `scena-demo.vercel.app`.
- QM răspunde din reguli (fără model), cu vocea browserului (mai puțin frumoasă). Pe ecran apar etichetele „variantă locală” și „voce browser”.
- Datele sunt o **copie**: ce s-a făcut pe siteul online (comenzi, aprobări) nu e acolo. „Starea scenei” arată „Fișier pe acest calculator”.
- Nimic nu pleacă pe internet (un paznic refuză orice conexiune spre alt calculator). Planul B nu poate „strica” siteul online și nici invers.
- Restul (harta, tur, Regie, comutatoare, copii) e aceeași aplicație.

**Pentru a opri planul B**: Ctrl+C în Terminal. La oprire scrie câte conexiuni a refuzat (de obicei 0) și că `.data/store.json` e neschimbat.

## După

- **Rotește cheile** [ONLINE] [DOAR TU]: cheia Anthropic, cheia ElevenLabs, parola (`SCENA_PASSWORD`), secretul de sesiune și cheile de ingestie (în Vercel, apoi o nouă instalare). Cheile au fost lipite în conversații în trecut: rotirea e obligatorie.
- **Plafon de cheltuială** [ONLINE] [DOAR TU]: pune o limită lunară în contul Anthropic și în ElevenLabs; aplicația nu are un plafon al ei, doar limite de întrebări.
- **Curăță**: „Pornește de la zero” pe online (după ce ai nevoie de copie), oprește emițătorul, oprește planul B. Fișierul `.plan-b/` conține copia datelor planului B: păstrează-l sau șterge-l, nu intră în git.
- **Ce a rămas de încercat de un om**: microfonul, vocea reală, camera la scanarea artistului, ecranul sălii; nimic din ele nu poate fi încercat de pe acest calculator.

## Ce s-a verificat pe siteul online (1 decembrie 2026, dimineața)

Verificat de Q.M. direct pe `scena-demo.vercel.app`, după publicarea versiunii cu repetiția:

- **Starea scenei**: „Totul merge”, date în Supabase, Model și Voce cu „cheie setată”, niciun comutator activ, 779 KB.
- **QM cu modelul real**: întrebarea despre oamenii de la blocul sanitar 3 și cea despre contractele cu Paza Demo Unu au primit răspunsul scurt, cu aceleași valori ca paginile.
- **Vocea**: `/api/qm/voce` a întors sunet real (MP3) în 1,1 secunde.
- **Emițătorul**: pornit, 4 bătăi, 3784 de evenimente primite, niciunul respins, apoi oprit. Fiecare bătaie a durat sub 3 secunde. Mărimea datelor a rămas la fel.
- **Atenție, ceasul**: „Ceas demo” era mutat pe siteul online (ecranele arătau 22:16 când în București era 06:53). Înainte de scenă pune-l unde vrei tu din Event Control.
- **Atenție, oglinda**: pe „Cum se leagă” oglinda arată 0 comenzi și 0 bilete până când cineva cumpără un bilet din magazin cu emițătorul pornit. Cele 8 comenzi vechi nu intră singure în oglindă. Pe scenă: cumpără un bilet, apoi arată pagina.

Neîncercat online de nimeni: comutatoarele de urgență apăsate în browser, turul parcurs cu cronometrul, microfonul și sunetul în sală.
