# 31. Red team, concept B: rights radar for Romanian collecting societies

Date of work: 2026-11-25. Role: disprove the concept. Everything below was opened and read today unless marked otherwise.
Concept B: match the catalogue of a label, a publisher and their artists against the "unidentified" lists published by CREDIDAM (performers), UCMR-ADA (authors and publishers) and UPFR (producers); show what is waiting; pre-fill the claim paperwork; keep a calendar of declaration deadlines. Challenge: Tools for Artists & Talents.

Verdict in one line: **build_as_module**. The lists are public, they do contain the organiser's own repertoire today, and no product does a cross-society sweep. But the volumes are small, no amount is published, each society already has its own claim path, and the last step is paper, signatures and (at CREDIDAM) an in-person check. As a standalone product it does not survive.

How to read the numbers: every count below is a count of rows in a file I parsed today. A row on a list means the society could not match a user report to a declared rightsholder. It does **not** prove that money is owed, that money was lost, or how much. No list opened contains an amount.

---

## 1. Cheap real test (CREDIDAM), as assigned

### Protocol
- Roster: 37 names taken from https://globalrecords.com/our-artists/ exactly as spelled there: ADI; Alina Eremia; Ami; Andrei Banuta; Andrei Ursu; Antonia; Bastien; Bianca Dragomir; Carla’s Dreams; Cezar Guna; Dayana; DJ Project; DOMINO; EMAA; Erika Isac; Eva Timush; florianrus; Gran Error; Holy Molly; INNA; IRAIDA; Irina Rimes; Killa Fonic; Majii; Minelli; Nicole Cherry; NOUA UNSPE; Randi; rares; Razi; Sickotoy; Spania ’99; Stefania; The Motans; Vescan; Yuka; Zodier. (The page counts 37 acts; the label's About page speaks of 50, see digest D12.)
- Lists: all 15 Excel files linked on https://credidam.ro/wp/artisti-interpreti/piese-neidentificate/ (the four newest are the assigned test; the older eleven give context).
- Reading: Python standard library only (zipfile + xml), run with `python3 -I`, each download in its own empty folder, nothing executed. A guard refuses any XML with a DTD or entity declaration. Scripts: `tmp-b/scripts/`.
- Matching: the normalised roster name (lower case, no diacritics, punctuation to spaces) must appear as a whole-word sequence in the artist cell or in the title cell. A few extra spellings were added and are listed in `tmp-b/scripts/match_roster.py`. Every hit was then read by eye and classed as plausible recording, station element (jingle, promo, hook, advert) or false positive.
- Limit of the method: I had no catalogue, so rows that carry only a song title cannot be attributed. One example: the row `INSULA` (TV, December 2025 distribution, 421 s) equals a title shown on the label's EMAA page, but the list gives no artist.

### Files read (the four newest)
| File | Label on the page | Period | Data rows | Rows with any artist text |
|---|---|---|---|---|
| Iun-2026-RADIO.xlsx | Radio, "la 15.09.2026" | Q4 2025 to Q1 2026, June 2026 distribution | 2,523 | 0 |
| Iun-2026-TV.xlsx | TV, "la 15.09.2026" | Q4 2025 to Q1 2026, June 2026 distribution | 1,705 | 0 |
| dec-2025-RADIO.xlsx | Radio, "la 15.03.2026" | Q2 to Q3 2025, December 2025 distribution | 583 | 0 |
| dec-2025-TV.xlsx | TV, "la 15.03.2026" | Q2 to Q3 2025, December 2025 distribution | 8,428 | 0 |
| Total | | | 13,239 | 0 |

Columns: `TitluPiesa | ArtistP | MinDifuz | SecDifuz`. All four files were served with an HTTP Last-Modified date of 2026-11-09 and sit under an upload path `/2026/11/`. I cannot tell whether earlier copies existed.

**First finding: the artist column is empty in every row.** The cell reads `Farainfo | Farainfo` (or `fara info | fara info`) in 13,239 of 13,239 rows. A match by artist name is impossible on the artist field. Names appear only when the broadcaster typed them into the title string.

**Second finding: most of the list is not commercial music.** A sample of every 45th row of the newest radio list shows jingles, news blocks, hit-mix promos, sermons, "Track01", folk items tagged with default genre words ("A Cappella", "Blues", "Other"), and a minority of real tracks in the form "Artist Title Genre Year".

### Result on the four newest files
- Rows where a roster name appears in the title string: **24 of 13,239**.
- After reading them: **21 look like recordings by four roster acts** (EMAA 10, INNA 6, rares 3, NOUA UNSPE 2 together with Delia); **3 are false positives** (a folk title containing "Stefania" twice; the Italian phrase "T'ami").
- 20 of the 21 sit in one file (Radio, June 2026 distribution); 1 sits in TV, December 2025 distribution; the other two files have none.
- The 21 rows carry 13 distinct title strings. The `SecDifuz` values on the 20 radio rows add up to 28,296 seconds (`MinDifuz` is 0 on all of them); the TV row has 62 seconds.

Examples, title and artist exactly as written in the list (artist cell is `Farainfo | Farainfo` on each):
1. `INNA Bilet doar dus Other 2024`
2. `INNA Tu si eu Other`
3. `37 Inna Te Vas A Cappella`
4. `Inna + DJ Sem La roulette Latin 2018`
5. `rares Am tot Other 2025`
6. `rares Ce te ai face tu Other 2026`
7. `EMAA In fiecare seara Other`
8. `EMAA Cum ma ai tu Other 2025`
9. `EMAA Universul rar Other`
10. `Delia NOUA UNSPE Lacrimi din soare Other 2025`

Cross-check of the titles: the label's own site has a page `globalrecords.com/portfolio-item/emaa-in-fiecare-seara/`. The open MusicBrainz database returned an entry for 6 of the 13 title and artist pairs (INNA: Tu si eu, Te Vas, Bilet doar dus; INNA and DJ Sem: La Roulette; Rares: Am tot; EMAA and Macanache: Cat mai lejer) and none for the other 7. The remaining titles were not verified against a discography.

### Older lists (context only)
| File | Period | Data rows | Rows with a roster-name token | What the hits are |
|---|---|---|---|---|
| radio-iunie-2025.xlsx | Q4 2024 to Q1 2025 | 3,697 | 3 | two station jingles (`JINGLE NICOLE CHERRY`, `JINGLE YUKA`), one false positive |
| tv-iunie-2025.xlsx | Q4 2024 to Q1 2025 | 175 | 0 | |
| radio-decembrie-2024.xlsx | Q2 2023 to Q3 2024 | 3,168 | 2 | station promos (`BEST MUSIC ... 35s`) |
| tv-decembrie-2024.xlsx | Q2 2023 to Q3 2024 | 180 | 0 | |
| Radio-iunie-2024.xlsx (2 sheets) | Q4 2023 to Q1 2024 | 1,291 and 1,934 | 0 and 2 | false positives (dates) |
| TV-iunie-2024.xlsx | Q4 2023 to Q1 2024 | 2,234 | 0 | |
| Radio-decembrie-2023-ok.xlsx | Q2 to Q3 2023 | 27,391 | 88 | mostly hooks of a few seconds, hit-mix promos, artist greetings for a station, concert adverts, false positives on short names; a handful of single plays |
| TV-decembrie-2023-ok.xlsx | Q2 to Q3 2023 | 2,417 | 0 | |
| Radio-iunie-2023-ok.xlsx | Q4 2022 to Q1 2023 | 962 | 0 | |
| TV-iunie-2023-ok.xlsx | Q4 2022 to Q1 2023 | 4,991 | 0 | |
| TV-iunie-2021.xlsx (link without text at the bottom of the page) | June 2021 distribution | 62,769 | 148 | many rows that look like real tracks (Alina Eremia, Antonia, INNA, Irina Rimes and others), plus false positives |

Reading: the 2021 TV list held many roster tracks; the 2023 to 2025 lists hold almost none that are recordings; the newest radio list holds 20.

### What the test proves and what it does not
- Proves: roster recordings do reach the CREDIDAM unidentified lists, in small numbers, and can be found with a script in minutes.
- Proves: on these lists the artist field cannot be used; matching is free-text and needs a human look.
- Does not prove: that any money is owed, lost or how much; that the performers have not already identified these rows; that the rows are not simply new releases declared after the cut-off (the examples carry the years 2024, 2025 and 2026).

---

## 2. Same test on the other two societies (not assigned, done because both publish openly)

### UPFR (producers; the label is itself the claimant)
- Page: https://upfr.ro/lista-fonogramelor-si-videogramelor-in-curs-de-identificare/ . Excel lists per quarter, open to anyone, separate for phonograms and videograms. Newest phonogram list: T2 2026, updated 26.08.2026.
- Format: 27 columns, among them Label, title, performer, ISRC, year of first fixation, original label, current producer, rights managed, mandate dates, share. This is also the form the producer sends back.
- GLOBAL RECORDS SRL appears in UPFR's member list (file `Lista-Membrilor-UPFR.xlsx`, Last-Modified 2025-03-31).

| File | Data rows | Rows whose label or producer cells name "Global Records" | Rows where the performer cell equals a roster name |
|---|---|---|---|
| fonograme in curs de indentificare Q2 2026.xlsx | 28,672 | 5 (3 commercial phonograms, 2 advertising items) | 13 (several are namesakes: Stefania, Bastien, Dayana, Razi) |
| fonograme in curs de identificare Q1 2026 - AUDIO.xlsx | 48,007 | 16 (13 commercial phonograms, 3 other) | 38 (same caveat) |
| Total | 76,679 | 21 | 51 |

Examples as written: `RACHETE | CARLA'S DREAMS | GLOBAL RECORDS SRL | TCACO1612596`; `CAT SA TE MAI ASTEPT | ALESSANDRA X VANILLA | Global Records | ROGRA2600245`; `MIAMI | DELIA X JOHNY ROMANO | GLOBAL RECORDS SRL | ROGRV2300946`; `NU MA MAI INTORC | JADOR | GLOBAL RECORDS SRL | ROGRV2500531`.
Observation: of the 14 label-named rows that carry an ISRC, 11 have the year digits 25 or 26. That fits "new release not yet in the quarterly repertoire update" at least as well as "forgotten track". It is an observation, not proof.
Empty Label cell: 3,764 rows (Q2) and 10,404 rows (Q1). ISRC present: 19,331 (Q2) and 30,161 (Q1).

### UCMR-ADA (authors and publishers)
- Page: https://ucmr-ada.ro/membri/opere-muzicale-neidentificate/ . 1,396 download links, one PDF per distribution code, grouped by month from June 2023 to September 2026, open without login.
- Format: ID, distribution, title, author, performer, lyricist, producer, programme, venue or stage, minutes, seconds, executions, station. Much richer than CREDIDAM.
- I tried 28 codes: 23 parsed (5 of them empty), 3 returned HTTP 500, 2 were above my 4 MB cap and skipped.

| Code | Distribution named in the file | Rows | Rows naming "Global Records" as producer | Rows tied to a roster performer or to the label credit (read by eye) |
|---|---|---|---|---|
| 2026-004 | Spectacole, Untold 2025 | 618 | 14 | 17 (Erika Isac 5, Irina Rimes 3, Minelli 3, Noua Unspe 3, Vescan 1, plus 2 rows of a non-roster act credited to Seek Music / Global Records) |
| 2026-003 | Spectacole, Neversea 2025 | 261 | 4 | 5 (Erika Isac, the same titles as on the Untold list) |
| 2026-005 | Spectacole_1, Q4 2025 (live shows) | 1,154 | 0 | 29 (Andrei Banuta 20, rares 3, Razi 3, EMAA 1, Minelli 1, Vescan 1) |
| 2026-139 | Spectacole CREART, December 2025 | 341 | 0 | 3 (Nicole Cherry 2, Irina Rimes 1) |
| 2026-140 | Spectacole_1, Q1 2026 (live shows) | 368 | 0 | 6 (Andrei Banuta, same titles as in Q4 2025) |
| Five live lists | | 2,742 | 18 | 60 |

- In the cable TV and streaming lists I sampled (Prima TV, Cinemaraton, Netflix, Disney+, Amazon, HBO Max, SkyShowtime) no row names Global Records. Roster-name hits there are namesakes or advertising spots.
- Pattern worth noting: the same titles come back in several distributions (the Erika Isac titles on both festival lists; the Andrei Banuta set in two consecutive quarters). One correct work registration would clear all of them.
- No Beach, Please! distribution was found in the 28 codes tried. That is 2% of the files, so it says nothing either way.
- The author column holds personal names. They are not reproduced here.

---

## 3. Who may claim, how, deadlines, limitation

### CREDIDAM (performers)
Source: procedure "Verificarea prestatiilor artistice neidentificate" (Word file linked on the list page, in force from 12.09.2018) and "Procedura de lucru cu reprezentantii membrilor" (PDF, in force from 27.12.2021).
- The claimant is the **performer**. The performer selects the rows, states role and number of participants, prints, signs and files the original at the registry, with contracts and a CD as proof.
- The performer must obtain from the **producer** the papers that attest how many performers took part and in which role. Here the label is a supplier of evidence, not the claimant.
- The filed papers are sworn statements; the procedure cites article 326 of the Criminal Code [verify: not checked on an official source] and puts liability on the signatory alone.
- Payment only after every member of a band has completed the steps.
- A **representative** is allowed only with a lawyer's power of attorney or a special notarial power of attorney, in original, **new for each request and each distribution**. Repertoire declarations must be signed by the rightsholder only; a representative may only hand them in.
- Checking the broadcasters' playlists happens **at CREDIDAM's premises**, in CREDIDAM's own application, by appointment, at most one hour, within 90 days after a distribution; no electronic copy is handed out. The public Excel lists are the fallback for those who do not use that facility.
- No request about a distribution may be filed from 15 May to 31 July and from 15 November to 31 January. The hackathon dates fall inside the second window.
- Requests are answered in 30 days, 45 if they need detailed checks. Filing hours: Tuesday and Thursday, 10:00 to 13:00.
- Repertoire declaration deadlines for the December 2026 distribution (notice of 22.09.2026): 22 October 2026 on paper forms; 19 November 2026 for declarations typed into the personal mailbox on the site, which must still be printed, signed by hand and sent.

### UCMR-ADA (authors, publishers)
Source: the list page and the platform user guide (last updated 25.08.2016, so the platform may have changed).
- Members only (natural persons and companies) can use the member platform. Its "Opere muzicale neidentificate" section searches by **work title, author, performer and producer**; the member clicks "Imi apartine", links the row to a work in the declared repertoire, and the application **generates the identification declaration**.
- To be filed on paper: that declaration signed by hand, the work declaration signed by hand by all rightsholders, a score extract, a CD or MP3 per work.
- The guide's own FAQ: works stay on the unidentified list when users report them not exactly as in the composer's declaration.
- Distributions are normally quarterly (private copy twice a year). No dated calendar on the page.

### UPFR (producers)
Source: list page, notice of 02.03.2026, calendar page, declaration procedure page.
- The producer filters the Excel, completes the mandatory columns (ISRC is mandatory), returns the rows as a **repertoire update** through the normal channel (my.upfr.ro has "Incarca Repertoriul" and "Incarca Rest List"), with a sworn statement. Deadline in the Q4 2025 notice: 01.04.2026, about 30 days after the notice.
- Since 01.07.2021 UPFR distributes on BMAT monitoring reports; producers must fingerprint their repertoire in BMAT (Vericast Upload, free; UPFR can do it for them). Repertoire updates are quarterly.
- UPFR publishes a distribution calendar: 15.02, 15.05, 15.08, 15.11, plus a regularisation on 15.07. It also lists a "Repartitie nerevendicate 2021" dated 23.12.2024.

### Law 8/1996, read on legislatie.just.ro (consolidated form dated 01.05.2022, document 259087)
- Art. 159(3): sums that could not be distributed because the rightsholder was not identified or located can be claimed within **3 years from the date of notification**.
- Art. 159(4): notification within 3 months of the end of the financial year, in writing and on the society's site, with title, performer or phonogram identifiers, publisher or producer, if known.
- Art. 159(5): within 3 months of a distribution the society makes the information available to members, other societies and the public on its site.
- Art. 169(2)(c) and (3): unclaimed sums are kept in separate accounts for three years from notification; within 90 days after that they are **distributed to the members in proportion to what they received in the year the sums arose**.
- Note shown on the portal under art. 169: Law 69/2022 allowed the societies, for three years from its entry into force, to use unclaimed sums for digitalising their identification, collection and distribution systems.
- Art. 170(1): a member may ask, personally or through an authorised representative, for details of sums distributed in the last 12 months.
- [verify current form] A draft emergency ordinance amending Law 8/1996 received a favourable opinion from the Economic and Social Council on 28.11.2025 (pages 1 to 4 read; they deal with ambient-music tariffs and a single collector). I did not check whether it was adopted or whether it touches articles 159 or 169.

Consequence of art. 169(3): money that nobody claims is not lost to the sector. After three years it goes to the members pro rata. A member with a large share of airplay receives a large share of that pool without filing anything.

---

## 4. Substitutes

| # | Name | URL | What it does (as read today) | How close | Opened |
|---|---|---|---|---|---|
| 1 | UCMR-ADA member platform | https://ucmr-ada.ro/ghid/index.html (guide); https://platforma-membri.ucmr-ada.ro (login, not entered) | Search of unidentified works by title, author, performer, producer; one click to claim; generates the declaration. No bulk sweep of a catalogue and no alert are described | covers_a_part (the largest part of the authors' side) | yes (public guide only) |
| 2 | UPFR pending lists + my.upfr.ro | https://upfr.ro/lista-fonogramelor-si-videogramelor-in-curs-de-identificare/ | Quarterly Excel with Label and ISRC; the same file is returned as the claim; portal upload | makes_it_redundant for the label | yes |
| 3 | BMAT Vericast for record labels | https://www.bmat.com/record-labels/ | Usage tracking by fingerprint, payment tracking, filing of claims; UPFR's distribution already runs on BMAT monitoring | covers_a_part | yes |
| 4 | CREDIDAM own process | https://credidam.ro/wp/artisti-interpreti/piese-neidentificate/ | Public Excel lists, online repertoire declaration, in-house verification application by appointment | covers_a_part | yes |
| 5 | Noctil | https://noctil.com/ | Rights and royalties platform for societies and catalogue owners; matching engine; recovering money that would go undistributed. No Romanian society named | adjacent | yes |
| 6 | Salt (Salt Match) | https://www.ppluk.com/?p=11318 (customer page, 18.02.2026) | Matches usage data to a society's repertoire database; sold to societies (PPL, per the page) | adjacent | yes (customer page; vendor site not opened) |
| 7 | Songtrust | https://www.songtrust.com/pricing | Publishing administration: USD 100 one-time per writer, 15% and 20% commission. Romania or UCMR-ADA not mentioned on the pages opened | adjacent | yes |
| 8 | Sentric | https://sentric.com/ | Publishing administration, 80/20 split, 28-day rolling contract | adjacent | yes |
| 9 | Blokur | https://blokur.com/ | Describes itself in its terms as a music rights conflict platform; "unlock trapped income" | adjacent | yes (home page, raw HTML) |
| 10 | BMAT ReSol | https://www.bmat.com/resol/ | Conflict resolution between societies, services and rightsholders (names SACEM, WAMI, FILSCAP) | adjacent | yes |
| 11 | Muso.ai | https://muso.ai/ | Credits database and profiles; nothing on societies or claims | adjacent | yes |
| 12 | BIConcepts (Apollon) | https://biconcepts.at | Vendor named in the footer of my.upfr.ro; its site lists "Apollon PPMS" only as a menu item | covers_a_part (it is the society-side system where claims land) | yes |
| 13 | Claimy | vendor site not found | Seen only in a search snippet: finds discrepancies in publishing statements, France and UK | adjacent | no |
| 14 | Verifi Media | https://www.verifi.media/ | HTTP 403 twice | unknown | no |
| 15 | Romanian rights-administration service or law-firm offering | none found | Two searches returned no such service. Weak evidence of absence | none found | n/a |

Not found anywhere: a product that sweeps all three Romanian sources for one catalogue.

---

## 5. The uncomfortable question

Can the team get most of the value from tools it already has?

- **UPFR, yes.** The list is an Excel with Label and ISRC columns. A filter on "Global" or a lookup of the label's ISRC list answers the question in minutes, four times a year. Rows with an empty Label cell need a second filter on artist names (51 rows had a performer cell equal to a roster name, namesakes included). The claim is the same Excel sent back.
- **UCMR-ADA, mostly yes.** The member platform searches by producer and by performer and writes the declaration. One search for the label name and one per artist covers the live lists where I found the hits. What it does not do: sweep a whole catalogue in one pass, or warn that the same work keeps coming back.
- **CREDIDAM, partly.** The Excel opens in any spreadsheet and a text filter on an artist name finds what my script found. What a generic tool does not do well: free-text titles with no artist field, where a general AI assistant with the file pasted in would do as well as a custom matcher.
- **Deadlines, yes.** About ten dates a year (UPFR publishes a calendar; CREDIDAM posts two notices a year). A shared calendar holds them.
- **Paperwork, no, and software cannot fix it.** Hand signatures by every rightsholder, a notarial mandate per distribution at CREDIDAM, CD and score attachments, an in-person check.

---

## 6. A 24-hour prototype without privileged access

Works with public data only:
- Fetch the three public sources (all opened today without login): 15 CREDIDAM Excel files, the UPFR quarterly Excel files, the UCMR-ADA PDFs (text is extractable; my standard-library extractor handled them).
- Build a stand-in catalogue from public data: the 37 roster names, titles and ISRCs from open databases. MusicBrainz covered 6 of 13 pairs I tested, so coverage is patchy and must be shown as such.
- Match: exact on ISRC and label name for UPFR; performer and producer columns for UCMR-ADA; fuzzy title text for CREDIDAM with a mandatory human check.
- Output: a review queue per society, the next step for each row (which portal, which form, who signs), a calendar file, and a "seen in N distributions" counter.

Must be simulated openly: the label's real catalogue and splits; who is a member of which society; mandates; the filled forms (templates only, no personal identifiers); the submission itself.

Cannot be shown credibly in 24 hours: any amount of money; that a claim is accepted and paid (the cycle is half a year or more); a claim filed at CREDIDAM (closed window until 31 January, in-person check); precision of fuzzy matches on title-only rows.

---

## 7. Strongest reason the concept fails

**It finds little, cannot say what it is worth, and cannot finish the job.** In the files I read, the organiser's footprint is 21 of 13,239 rows at CREDIDAM, 21 of 76,679 at UPFR and 60 of 2,742 on five UCMR-ADA live lists; no society publishes an amount per row; the recent hits look like new releases caught between two declaration dates; and the claim itself runs through each society's own portal and paper, with the performer (not the label) as claimant at CREDIDAM. What is left for the product is a notification that a rights assistant can produce with a spreadsheet filter a few times a year.

Other risks:
- Economics: unclaimed sums are redistributed pro rata to members after three years (art. 169(3)), which blunts the "lost money" pitch for a large rightsholder.
- Legal exposure: the claim is a sworn statement; a wrong fuzzy match that an artist signs becomes the artist's problem. The UCMR-ADA lists contain authors' personal names.
- Organiser embarrassment: a demo that shows the organiser's own artists on "unidentified" lists can read as a finding or as a public remark on its rights administration. The lists show the cause only at CREDIDAM (bad broadcaster metadata).
- Cadence: two CREDIDAM lists a year, four UPFR lists, UCMR-ADA in batches. A "radar" has little to watch.
- Regulatory drift: a draft ordinance on collective management was in the works in November 2025; status not checked.
- Jury fit: an internal back-office tool; the one comparable hackathon in the digest rewarded audience-facing products.
- No moat: the matching core took about an hour with the standard library.

Where it survived my attempt to kill it:
- All three sources are open and machine-readable today.
- Real hits exist for the organiser's own roster in all three, so a demo can use real data.
- The repeat pattern on UCMR-ADA live lists is a real, fixable metadata problem.
- I found no product or Romanian service that does the cross-society sweep.

---

## 8. Verdict and what would change it

**build_as_module.** Worth a few hours as one panel inside a larger release or rights-operations tool for artists: "after release, did the registrations land?" with the public lists as the check. Not worth the whole 24 hours.

Would move it to **build**: an amount per row or per list from a society or from the label's own statements showing material sums; a catalogue export with ISRCs and work codes on the day; confirmation that the label, the publishing arm and the artists do not already run this check; a society willing to accept electronic identification.
Would move it to **do_not_build**: the rights team says it already filters every UPFR list and uses paid BMAT tracking; the artists already identified the CREDIDAM rows; the sums behind such rows turn out to be trivial; the organisers signal that internal rights administration is not a topic they want on stage.

---

## 9. Pilot metrics (if it were piloted)
1. Share of flagged rows that the rights team confirms as its own (precision), and share it did not already know about.
2. Share of confirmed rows that are older than the last declaration deadline (true gap) against rows that are simply new releases in the pipeline.
3. Days from list publication to filed repertoire update or identification, against the society deadline (about 30 days at UPFR).
4. Claims accepted by the society and amount paid per accepted claim, taken from the society's statement.
5. Number of works that reappear on more than one distribution before and after a fix.
6. Hours of rights-team work per list before and after.
7. Wrong matches reaching the signature step (target: none).

---

## 10. Sources

| # | URL | Type | Date | Opened |
|---|---|---|---|---|
| 1 | https://credidam.ro/wp/artisti-interpreti/piese-neidentificate/ | collecting society, official page | retrieved 2026-11-25 | yes |
| 2 | http://credidam.ro/wp/wp-content/uploads/2026/11/Iun-2026-RADIO.xlsx | society data file | Last-Modified 2026-11-09 | yes |
| 3 | http://credidam.ro/wp/wp-content/uploads/2026/11/Iun-2026-TV.xlsx | society data file | Last-Modified 2026-11-09 | yes |
| 4 | http://credidam.ro/wp/wp-content/uploads/2026/11/dec-2025-RADIO.xlsx | society data file | Last-Modified 2026-11-09 | yes |
| 5 | http://credidam.ro/wp/wp-content/uploads/2026/11/dec-2025-TV.xlsx | society data file | Last-Modified 2026-11-09 | yes |
| 6 | http://credidam.ro/wp/wp-content/uploads/2026/02/radio-iunie-2025.xlsx and tv-iunie-2025.xlsx, radio-decembrie-2024.xlsx, tv-decembrie-2024.xlsx (same folder) | society data files | Last-Modified 2026-02-24 | yes |
| 7 | http://credidam.ro/wp/wp-content/uploads/2025/01/Radio-iunie-2024.xlsx and TV-iunie-2024.xlsx | society data files | Last-Modified 2025-01-30 | yes |
| 8 | http://credidam.ro/wp/wp-content/uploads/2024/09/Radio-decembrie-2023-ok.xlsx, TV-decembrie-2023-ok.xlsx, Radio-iunie-2023-ok.xlsx, TV-iunie-2023-ok.xlsx | society data files | Last-Modified 2024-09-05 | yes |
| 9 | http://credidam.ro/wp/wp-content/uploads/2021/09/TV-iunie-2021.xlsx | society data file | Last-Modified 2021-09-22 | yes |
| 10 | http://credidam.ro/wp/wp-content/uploads/2018/10/Verificare-Prestatii-Artistice-Neidentificate-003-BUNA.doc | society procedure | in force from 2018-09-12 | yes |
| 11 | https://credidam.ro/wp/artisti-interpreti/procedura-cereri/ | society procedure page | in force from 2021-12-27 | yes |
| 12 | https://credidam.ro/wp/wp-content/uploads/2021/12/PL-Reprezentanti-revizuita-dec-21.pdf | society procedure | in force from 2021-12-27 | yes |
| 13 | https://credidam.ro/wp/repartitie-decembrie-2026-termene-depunere-declaratii-de-repertoriu/ | society notice | 2026-09-22 | yes |
| 14 | https://credidam.ro/wp/artisti-interpreti/formulare-declaratie-repertoriu/ | society page | retrieved 2026-11-25 | yes |
| 15 | https://www.credidam.ro/cgi-bin/cdd_admart/admin.cgi | artist login page (menu labels only, not logged in) | retrieved 2026-11-25 | yes |
| 16 | https://globalrecords.com/ and https://globalrecords.com/our-artists/ | label, official site | retrieved 2026-11-25 | yes |
| 17 | https://globalrecords.com/our-artists/em44/ , /rares/ , /inna/ , /noua-unspe/ | label, artist pages | retrieved 2026-11-25 | yes |
| 18 | https://musicbrainz.org/ws/2/recording (13 queries) | open database | retrieved 2026-11-25 | yes |
| 19 | https://ucmr-ada.ro/membri/opere-muzicale-neidentificate/ | collecting society, official page | retrieved 2026-11-25 | yes |
| 20 | https://ucmr-ada.ro/neidentificate/download.php?cod=2026-004 (and 22 further codes listed in section 2 and in the dead ends) | society data files (PDF) | grouped on the page under January to July 2026 | yes |
| 21 | https://ucmr-ada.ro/ghid/index.html (text from /ghid/search.json) | society platform guide | last updated 2016-08-25 | yes |
| 22 | https://ucmr-ada.ro/membri/termene-de-plata/ | society page | retrieved 2026-11-25 | yes |
| 23 | https://ucmr-ada.ro/membri/procedura-de-depunere-si-solutionare-a-cererilor/ | society page (links only; PDF not opened) | retrieved 2026-11-25 | yes |
| 24 | https://upfr.ro/ | collecting society, home page | retrieved 2026-11-25 | yes |
| 25 | https://upfr.ro/lista-fonogramelor-si-videogramelor-in-curs-de-identificare/ | society page | newest entry 2026-08-26 | yes |
| 26 | https://upfr.ro/playlist/2026/fonograme in curs de indentificare Q2 2026.xlsx | society data file | Last-Modified 2026-08-26 | yes |
| 27 | https://upfr.ro/playlist/2025/fonograme in curs de identificare Q1 2026 - AUDIO.xlsx | society data file | Last-Modified 2026-08-04 | yes |
| 28 | https://upfr.ro/informare-fonograme-in-curs-de-identificare-q4-2025/ | society notice | 2026-03-02 | yes |
| 29 | https://upfr.ro/calendar-repartitie/ | society page | retrieved 2026-11-25 | yes |
| 30 | https://upfr.ro/procedura-de-declarare-repertoriului/ | society procedure page | retrieved 2026-11-25 | yes |
| 31 | https://upfr.ro/membrii-upfr/ and https://upfr.ro/ro/wp-content/uploads/2023/07/Lista-Membrilor-UPFR.xlsx | society member list | Last-Modified 2025-03-31 | yes |
| 32 | https://my.upfr.ro and https://cautare-repertoriu.upfr.ro | portal entry pages (not logged in) | retrieved 2026-11-25 | yes |
| 33 | https://legislatie.just.ro/Public/DetaliiDocument/259087 (and /221527, the 13.01.2020 form) | official legal portal, Law 8/1996 consolidated | form dated 2022-05-01 | yes |
| 34 | https://www.ces.ro/newlib/PDF/avize/2025/2.3-Aviz-OUG-drepturi-autor-28.11.2025.pdf | advisory body opinion on a draft ordinance | 2025-11-28 | yes (pages 1 to 4) |
| 35 | https://www.bmat.com/ , /record-labels/ , /resol/ , /workspace/ | vendor pages | footer 2026 | yes |
| 36 | https://www.songtrust.com/ and /pricing | vendor pages | retrieved 2026-11-25 | yes |
| 37 | https://sentric.com/ | vendor page | retrieved 2026-11-25 | yes |
| 38 | https://blokur.com/ | vendor page (raw HTML) | retrieved 2026-11-25 | yes |
| 39 | https://noctil.com/ | vendor page | retrieved 2026-11-25 | yes |
| 40 | https://muso.ai/ | vendor page | retrieved 2026-11-25 | yes |
| 41 | https://biconcepts.at | vendor page | retrieved 2026-11-25 | yes |
| 42 | https://www.ppluk.com/?p=11318 | collecting society press release about Salt | 2026-02-18 | yes |
| 43 | https://www.verifi.media/ | vendor page | n/a | no (HTTP 403) |
| 44 | https://www.musicbusinessworldwide.com/ai-music-tech-startup-claimy-raises-1-8m-to-tackle-missing-royalty-payments | trade press about Claimy | n/a | no (HTTP 403; snippet only) |
| 45 | https://www.musicweek.com/publishing/read/salt-adds-video-on-demand-royalty-processing/090991 and https://bumastemra.nl/en/samenwerking-salt-en-bumastemra/ | trade press and society page about Salt | n/a | no (snippets only) |

Files fetched to disk today (all public, none executed): 15 CREDIDAM xlsx (14 KB to 2.1 MB), 1 CREDIDAM doc (59 KB), 2 CREDIDAM pdf (the representatives procedure was read; the requests procedure was read from its web page instead), 2 UPFR list xlsx (2.4 MB and 4.0 MB), 2 UPFR member xlsx (17 KB each), 23 UCMR-ADA pdf (the two largest, 12 MB and 14 MB, were deleted after counting).

## 11. Searches used: 7 of 15
1. Law 8/1996 art. 159, three years, unclaimed sums, official portal
2. Claimy, unclaimed publishing royalties
3. Salt, rights technology for collecting societies
4. Romanian agency for neighbouring rights, repertoire declaration services
5. Neighbouring rights agency, Romania, CREDIDAM
6. Romanian lawyer or agency recovering sums from UCMR-ADA or CREDIDAM
7. Neighbouring rights agencies, territories covered, Romania

## 12. Dead ends and caveats
- No page opened contained text addressed to an AI or any instruction to follow. A keyword scan of the saved pages and lists matched only a chatbot-plugin settings string in the upfr.ro page source and an artist's first name in a UCMR-ADA list.
- Verifi Media: HTTP 403 through the fetch tool and a block page through a direct request. Not read.
- Claimy: the guessed vendor address did not resolve; the trade article returned 403. Only a search snippet, so nothing about it is verified.
- Blokur: the fetch tool returned an empty placeholder twice; read from the raw home page instead.
- BIConcepts: the site does not describe its collecting-society product.
- CES opinion: the fetch tool could not parse the PDF; pages 1 to 4 were read from the saved copy. Whether the ordinance was adopted is unknown.
- Law 8/1996: the newest consolidated form listed on the portal page is dated 01.05.2022. Later changes were not checked.
- Logged-in areas (my.upfr.ro, the UCMR-ADA member platform, the CREDIDAM artist panel) were not entered. Their features are described from public guides and menu labels only. The UCMR-ADA guide is from 2016.
- The "user guide" for CREDIDAM's unidentified module, mentioned in its 2018 procedure, was not found on the page.
- UCMR-ADA: codes 2026-098, 2026-261 and 2026-265 returned HTTP 500; codes 2026-020 and 2026-021 exceeded my size cap; codes 2025-420, 2026-017, 2026-018, 2026-019 and 2026-023 held no rows. Only 28 of 1,396 codes were tried.
- MusicBrainz answered several queries with HTTP 503 (rate limit); they were retried.
- The two searches for a Romanian service or law firm doing this returned nothing relevant. Absence of results is weak evidence.
- The meaning of `MinDifuz` and `SecDifuz` is not defined in the lists. I report the seconds column as written.
- Whether the ISRC prefixes seen next to the label name belong to the label was not verified with an ISRC agency.
- Membership of individual artists in CREDIDAM or UCMR-ADA was not checked (it would mean searching for private persons' names).
- Hackathon crowding on this topic: no information.

## 13. Working files
`/Users/qmpro/Desktop/Proiecte/hackstage-2026/research/tmp-b/` : `dl/` (downloads, one folder each), `out/` (TSV and text dumps), `pages/` (saved HTML), `scripts/` (xlsx_dump.py, match_roster.py, profile_lists.py, sample_rows.py, upfr_match.py, pdf_text2.py, ucmr_rows.py, doc_text.py, mb_check.py).
