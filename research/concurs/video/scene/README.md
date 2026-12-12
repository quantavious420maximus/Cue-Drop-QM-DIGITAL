# Scene Cue Drop (screen recordings)

mp4 H.264 yuv420p 30 fps, no audio. Desktop 1920x1080; phone scenes (13, 15, 17) 780x1688 (390x844 CSS px, upscaled 2x). Real UI, simulated data ("seara grea", Thu 9 July 21:45, started from /telecomanda), large cursor with click ripple.

| File | s | Shows |
|---|---|---|
| 00-deschidere | 31.5 | Ticket shop ~6 s, Event Control ~6 s, then 5 functions with menu clicks: Event Control, QM panel open (no typing), Structura, shop, Studio |
| 01-montaj-functii | 38.2 | Same 5-function tour, slower |
| 02-ec-cifre | 21.1 | Cursor over the five KPI tiles |
| 03-ec-harta | 17.5 | Festival (3D) to Harta plata and back |
| 04-ec-atentie | 14.6 | Click Bar 6 card (stock 14%, ~80 min) |
| 05-ec-taburi | 25.0 | Sectoare, Porti, Stocuri, Ziua |
| 06-ec-timp | 19.3 | Time cursor: play, 10x |
| 07-ec-sim-live | 16.4 | Simulare / Live switch and back |
| 08-ec-evacuare | 26.7 | Evacuare panel, confirmation opened, cancelled with "Renunt" (nothing confirmed) |
| 09-ec-anunt-mesaje | 19.8 | Anunt participanti and Mesaje windows (nothing sent) |
| 10-qm | 44.4 | QM: "Ce probleme avem?" then "Trimite doi oameni de la securitate la intrarea de nord-vest." typed char by char; people walk on the 3D map; then Decizii |
| 11-decizii | 18.2 | Decision register with the new decision |
| 12-structura-departament | 24.5 | Structura tree: direction Siguranta si medical, department Securitate si paza |
| 13-telefon-eu | 23.7 | Steward phone /eu: "Sunt la post", Sarcini, Harta |
| 14-magazin-plata | 46.1 | Ticket, cart (typed e-mail/name), simulated payment, confirmation |
| 15-telefon-bilet-poarta | 27.9 | "Biletul meu" with QR, then gate: code typed, Valideaza, green "Permis" |
| 16-creatie | 39.2 | Studio fani, Creatie, Spark, QM search "vreau ca artistul sa le spuna fanilor ca ne vedem vineri" -> recommends Mic Drop |
| 17-telefon-frontrow | 27.4 | Frontrow: missions, feed, leaderboard |
| 18-final | 30.7 | Event Control, Vedere de ansamblu, zoom out |

`qm-raspunsuri.json`: exact QM answers captured (scene 10-qm).

Notes: the script says 23:40; the app's prepared evening is 21:45. Structura shows 964 people / 12 directions (script: 959 / 84). 18-final camera rise is subtle (map already starts as overview).

## v4 scenes (prefix v4-)

Same method (own server, throwaway password, simulated "seara grea"). Phone scenes are 780x1688.

| File | s | Shows |
|---|---|---|
| v4-departamente | 12.7 | Structura: Juridic, Siguranta -> Securitate si paza, Baruri/alimentatie -> Curatenie, Baruri si bauturi |
| v4-marfa-bar6 | 28.3 | Bar 6 card, "Trimite marfa la Bar 6", confirm "Trimite", status "Echipa e pe drum", decision recorded |
| v4-telefon-sef-bar | 17.8 | /eu of post 60b.1 (Coordonator aprovizionare baruri, who receives the request): Sarcini shows "Du marfa la Bar 6" |
| v4-telefon-securitate | 23.7 | /eu of Agent interventie (sent by the QM command): "Pe drum, Mergi la Intrarea de nord-vest", Sarcini, Mesaje |
| v4-sectoare-crowd | 58.6 | Sectoare tab, Nibiru Arena 90%, time cursor 10x with forecast, QM command "Trimite crowd control de la Eclipse Music Spot la Beach, Please! Stage." and people moving (answer in qm-raspunsuri.json) |
| v4-evacuare | 45.0 | Evacuare confirmed (exercise, local only): red exit routes, banner, notice to participants in "Anunt participanti" |
| v4-creatie-placi | 57.1 | Studio fani, GPU panel with the real RunPod card list and $/h prices (opened, scrolled slowly, closed; nothing started, no estimates because none were ever run), Spark QM search, Synapse, Skyline workflow, node added, workflow pasted at the end |
| v4-bilet-artist | 57.5 | Shop, cart with favourite artist choice, simulated payment, confirmation, ticket with the artist-message card |
| v4-frontrow-organizator | 42.2 | Console Frontrow: approval queue, Misiuni, Feed, Rezultate, Premii, then Studio fani |
| v4-frontrow-fan | 25.4 | Phone: fan panel (points), missions, leaderboard, rewards shop |
| v4-telefon-fan-locatie | 45.7 | Phone: ticket, Locatia mea, consent "Da, pornesc locatia", map, bars with queues, friends, crowd heatmap |

Note: GPU panel shows prices per hour only (time estimates exist only after real runs). Not possible: the artist's message video on the ticket (needs HeyGen; no prepared clip exists, the ticket honestly says the message comes after approval).
