# 45. Red team, concept I: demand-triggered coaches and per-person beds ("Convoi")

Research date: 2026-11-25. Searches used: 11 of 12. "RAW" = value seen in raw page text fetched with curl. "SUM" = as summarised by the search or fetch tool, not opened.

## Verdict

**build_as_feature_of_something_else.** The bed half is already the organisers' own business, sold on their own sites through a group-owned licensed travel agency. The coach half addresses a gap I could not find filled (no official long-distance coach from Romanian cities), but it is a once-a-year logistics and licensing business with no public demand data, and the software part is a pledge counter plus arithmetic.

## 1. Premises checked

| Premise | Holds | Finding |
|---|---|---|
| Selly said ticket plus train was considered and is hard | Partly | RAW, Economedia interview (press, 2025-11-07): he said a "bilet + bilet de tren" package was considered but is hard "pentru că majoritatea trenurilor sunt operate de CFR". Same answer: he does not want to raise the ticket price for everyone to include transport, CFR's site is now decent, and the real problem was that train seats sold out. He adds that Nibiru is 3 minutes on foot from Costinești station. He talks about trains, not coaches, and frames it as "plan early". https://economedia.ro/video-interviu-economia-din-spatele-nibiru-un-festival-care-s-a-transformat-in-statiune-cine-finanteaza-investitia-de-50-milioane-de-euro-si-cum-va-produce-venituri-selly-romania-s-a-dez.html |
| Mayor: far fewer beds than participants | Yes, but it cuts against the concept | About 60,000 places against about 150,000 people on one evening (ProTV, press, 2026-06-26, from note 05). A physical shortage. Software that sells beds does not add beds; ANAT put occupancy at 98 to 99% (same source). https://stirileprotv.ro/divers/costinesti-devine-una-dintre-cele-mai-scumpe-statiuni-la-inceputul-lunii-iulie-12-000-de-lei-cu-mic-dejun.html |
| The festival has a bus page | Yes, local only | RAW, official page: 25 RON per ride, 10 RON volunteers, 150 RON airport shuttle from OTP, "more than 100 shuttle buses and minibuses", routes from Constanța and Mangalia stations and resorts. No route from any other Romanian city. Page says "Expect delays". https://beach-please.ro/buses |
| The group has a travel company | Yes, and it already does the bed half | Valiza SRL, held equally by Selly and Global Records Group (Economica, press, 2025-05-10, note 02). RAW, its launch release (Zile și Nopți, press release, 2025-07-01): "deține licență de turism emisă de Ministerul Turismului", works as tour operator. RAW, StartupCafe (press, 2026-07-22): joined ANAT, "funcționează atât ca organizator, cât și ca intermediar". The licence itself was not checked in the ministry register. https://zilesinopti.ro/2025/07/01/selly-valiza-agentie-turism-generatia-z/ , https://startupcafe.ro/agentia-de-turism-fondata-de-selly-intra-in-anat-vloggerul-va-coordona-un-grup-pentru-festivaluri-si-turism-de-experienta-103729 |
| Travel is what blocks ticket purchases | Unknown | No source. Selly's own cost estimate (RAW, same interview): accommodation about 1,500 lei, total 2,500 to 3,000 lei per attendee, "efort financiar semnificativ". That shows cost pressure, not lost sales. The organisers claim over 600,000 participations in 2026 (note 04). |
| AI is needed to cluster demand and set thresholds | No | The buyer's locality is in the ticketing data. A threshold is coach cost divided by seat price. |

## 2. Real test (about 25 minutes, public pages)

What the organisers already sell or point to, read today:

- **Festival camping, 2027, on the festival site.** RAW https://beach-please.ro/camping (official): Camping Pass 5 days €49; pre-pitched tent for 2 €49; glamping for 2 €299, for 4 €349; Squad Cabin for 4 €499; Regular Container Home for 4 €599; Premium Container Home for 2 €599; Premium Studio for 2 €699; Tiny House 2 to 4 €1,200; Expandable Container Home 4 to 6 €1,500; Campervan Pass €359. "Tents, cabins and homes are priced per unit." Four units show SOLD OUT (Squad Cabin, both Container Homes, Premium Studio), seven and a half months before the festival. Stock counts are not shown.
- **Resort camping in the ticket checkout.** RAW, text in nibiru.net page data (official): camping "operat de Lun.R Camp", six accommodation types, "Cumperi împreună cu biletul", "Plata se face cu biletul de festival, în același checkout", free cancellation at least 7 days before check-in, instalments, some tents "disponibil doar ca pachet". 2027 camping "în curând". https://nibiru.net/camping
- **Hotels through Valiza.** RAW, same page data: "Hoteluri, pensiuni și vile de pe tot litoralul, oferite de partenerul nostru Valiza.ro", "Partener Oficial NIBIRU", and "Cu biletul Nibiru primești 50 RON discount la orice cazare pe valiza.ro". valiza.ro itself returned 403 to curl, so its prices were not read. A festival page https://beach-please.ro/accomodations is indexed (SUM: Valiza as official partner, weekly Golden Circle raffle for bookings) but returns 404 today.
- **Long-distance transport.** Official guide (RAW, https://beach-please.ro/guide) links to CFR Călători and Google Flights and says buses run from Bucharest to Constanța "or even directly to Costinești". CFR added two night trains per night in 2026 (note 05). One search for a coach or ticket-plus-coach offer from Cluj, Iași or Timișoara returned nothing (SUM). Commercial coaches exist: FlixBus lists Constanța; an aggregator lists Costinești to București from 100 lei (SUM, undated listing pages). https://flixbus.com/bus/constanta
- **Peer festival.** RAW https://untold.com/accommodations (official): "Passes & Accommodations", "Accommodations Starting at : 806.00 Lei", on its own platform (footer "Powered by Rhuna"). No official coach offer from cities found (SUM). electriccastle.ro/transport is client-rendered, not read.

Demand-triggered coaches elsewhere:

- **Rally (US).** RAW https://rally.co/ (vendor page): "trips are confirmed wherever there's enough demand". RAW, its help article (2020-08-10): "We typically require a minimum of five (5) riders from a given Rally Point in order to confirm the stop". Press reports a 25-rider trip minimum in older coverage (SUM). No results figures found. https://rallybus.freshdesk.com/support/solutions/articles/247428-will-my-bus-have-multiple-stops-on-the-way-to-the-venue-
- **Big Green Coach (UK).** RAW https://www.biggreencoach.co.uk/ (vendor page): "official and exclusive carbon neutral travel provider" for Boardmasters, Creamfields, Download and others; "17 successful years"; deposits and payment plans. It sells fixed pick-up networks as a contracted partner, not threshold routes. Vendor claims, SUM: over 5,000 coach travellers and over 200 vehicles for Boardmasters 2023; 83 pick-up points for Download.
- **Package sellers that failed.** Festicket and Pollen both entered administration in 2022, leaving promoters and customers unpaid (press, SUM). https://completemusicupdate.com/ticketing-and-event-company-pollen-collapsed-owing-78-6-million/
- Zeelo and Kaboodle: not reached.

What the test showed: the bed half exists and is selling out without the concept. The coach half is empty in Romania as far as one search shows, and abroad it works as a contracted operator business (Big Green Coach), with threshold confirmation proven only as a mechanism (Rally), not as published results.

## 3. Law

- **Package travel.** RAW, OG 2/2018 on the official portal https://legislatie.just.ro/Public/DetaliiDocument/204233 : art. 3 pt. 12, a package is a combination of at least two different types of travel services for the same trip, including services bought from one point of sale and selected before payment, or sold at a total price. Art. 3 pt. 1, a travel agency holds "o licență de turism valabilă". Art. 18(1), organising agencies give guarantees for refund of all payments in insolvency, plus repatriation where passenger transport is included. Art. 20(1), the organiser licence requires proof of that guarantee. The exclusion for under 24 hours does not apply when an overnight stay is included. Pre-contract information must state the minimum number of persons and the deadline for cancelling if it is not reached (art. 5), which is the legal home of a "route confirms at N" rule; the exact notice periods in art. 13(5) were not read [verify]. Price increases need 20 days' notice. Coach plus bed sold together is therefore a package; a hackathon team cannot sell it, Valiza can. Licensing authority and required documents: https://edirect.e-guvernare.ro/Admin/Proceduri/ProceduraVizualizare_old.aspx?IdInregistrare=25073 (official procedure page, RAW).
- **Coach alone.** The carrier must be a licensed road transport operator; an occasional service carries a pre-constituted group under a single contract per trip, with a control document issued by ARR (RAW https://www.arr.ro/instructiuni-eliberare-documente_doc_739_transport-ocazional_pg_0.htm ). The group definition I read is from OUG 109/2005, which the portal served; the current act is OG 27/2011 [verify]. Whether selling single seats to strangers counts as an occasional service or needs a regular-service licence: [verify]. ANAT is contesting a draft that adds duties for occasional services (press, SUM).
- **Minors.** Minimum age 14; Selly said 20% of 2025 attendees were 16 to 17 (note 42, f3). Matching strangers into shared rooms and overnight coaches with minors needs parental consent and a duty-of-care design [verify]. The festival already has a parental consent page (https://beach-please.ro/parental-consent).
- **Money held before a route confirms.** Taking payment for pledges means holding customer funds; use card pre-authorisation through the existing processor, not a balance.

## 4. The uncomfortable question

Yes. Valiza (licence, guarantee, accommodation inventory) plus one contracted coach operator plus the existing ticket checkout, which already adds camping to the cart, could sell a coach seat as a cart add-on today. Interest per city can be collected with a form in the "My Ticket" area or read from buyers' billing localities. Go or no-go per route is a spreadsheet. Fans without it use CFR, FlixBus and BlaBlaCar.

## 5. Money

Fans pay per seat; the coach operator is paid per chartered vehicle; the margin is seat revenue minus charter cost at the achieved load, minus payment fees and refunds for failed routes. On beds, Valiza already earns the agency margin. Unknown and needed: ticket buyers by county (ticketing data); a charter quote per route for July (ask three operators); train price and seat availability for the same dates (CFR site); share of buyers who would switch (pledge test with a deposit); number of people who did not buy a ticket because of travel (survey of abandoned checkouts). The business runs about five days a year for the festival; resort evenings are a separate, smaller question.

## 6. Demo

Real: the official pages above; a working pledge page where a ticket holder picks a city and the route bar fills; go or no-go logic with the legal minimum-number deadline; test-mode payment hold. Simulated: demand per city, coach prices and contracts, any bed inventory, the licence holder.

## 7. Strongest surviving version

Drop beds and crew matching. Build "coach from my city" as an add-on in the ticket holder area, run by Valiza as organiser: a ticket holder pledges a seat with a card hold; each city shows a public progress bar and a decision date; at threshold Valiza charters a licensed operator, otherwise holds are released. The organisers get a demand map by city before spending anything. It is one module of a ticket-holder companion, not a standalone product.

## Not reached

Valiza's site and prices (403); Zeelo, Kaboodle; Electric Castle transport page; the ministry licence register; OG 27/2011 current text; any figure for how attendees travel today.
