# 45 · Red team of Concept G, "sponsored perks" (Cinste)

Retrieved 2026-11-25. Marking: **RAW** = I read the raw page text (curl); **SUM** = search or fetch-tool summary only; **NOTE nn** = taken from a local note, not re-opened. Searches used: 10 of 12. Not legal advice.

Verdict: **build_as_feature_of_something_else**. The campaigns are frequent, but the two parts the concept sells as new (proof checking for sponsor perks, delivery on the ticket) are either not needed by sponsors or already exist in the organisers' own platform.

## 1. Premises

| # | Premise | Holds | Finding |
|---|---|---|---|
| 1 | Exam-grade campaign with a proof-upload form | yes, but not sponsor money | Official news 2025-06-10: students with 10 at the Baccalaureate "fill out a form at beach-please.ro/10-la-bac, where they'll upload official proof"; ticket holders get a Golden Circle upgrade "subject to availability". No sponsor is named: the organiser paid. RAW https://beach-please.ro/news/perfect-bac-score |
| 2 | Bank contest with its own rules | yes | NIBIRU lists three campaign rulebooks: "Profile Pic", "Spin the Wheel & Guess the Artist", "Plătește cu BT și poți câștiga o mașină". RAW https://nibiru.net/legal/regulament-campanie . The bank hosts at least six more rulebooks for these two properties on its own site (titles in search results; PDFs return HTTP 403 to curl and to the fetch tool). |
| 3 | Black Friday with a marketplace needed a separate rulebook and an addendum | partly | The rulebook and addendum exist, but they cover tickets.beach-please.ro only and never mention eMAG (NOTE 00, D5). That is a documentation mismatch, not a sponsored perk. |
| 4 | "No event in Romania survives without sponsors" | yes | Selly, Economedia (NOTE 07, 42). Not re-opened. |
| 5 | Late fees of 15 EUR, 10 EUR, 75 lei | yes | Rules art. 4.8 to 4.11: fees of 10 and 15 EUR, VAT 21% included, invoiced by Beach Please Festival S.R.L. RAW https://beach-please.ro/rules?lang=ro . NIBIRU site strings: "se percep servicii de 75 RON" after the 7-day term. RAW https://nibiru.net/legal/regulament-campanie (embedded interface text) |
| 6 | A sponsor would pay a fan's fee | no evidence | No case found at either property, and one international search found no brand paying ticket fees (only vendor blog posts about sponsored water, shade, bonus credit). |
| 7 | Sponsor perks need proof checked from documents | no | See the test below: in every sponsor-funded case found, the sponsor checks eligibility inside its own app or account. |
| 8 | Putting a perk on the ticket needs a new product | no | The platform already has the objects (section 3). |

## 2. Real test: proof-based or sponsor-funded campaigns, 2025 to 2026

Thirteen found (more than the five asked for), so frequency is not the weakness.

| # | Campaign | Who funds | How eligibility was proven | How the reward was delivered | Source |
|---|---|---|---|---|---|
| 1 | 10 at the Baccalaureate, 2025 | organiser | document upload on an in-house form | free ticket or Golden Circle upgrade | RAW, URL above |
| 2 | Students free on Promenada, 2026 | organiser | form: name, e-mail, university, faculty and year, photo of student card "vizat pe anul în curs" (JPG, PNG, HEIC, max 50MB), then day selection; one ticket per event day | generated ticket | RAW https://studenti.nibiru.net/ |
| 3 | Wireless ticket holders, 17% off, April 2026 | organiser | form and ticket upload (SUM, NOTE 42) | unique code | 17% RAW https://zilesinopti.ro/2026/04/08/beach-please-wireless-festival/ |
| 4 | Valentine's "No Break-Up Ticket", 2026 | organiser | tagged Instagram story, no check described | bundle price | NOTE 42 https://beach-please.ro/news/valentines-day |
| 5 | BT Pay x Beach, Please! 2025 | bank | bank-side (new BT Pay user) | 10,000 codes for a free GA to GA Plus upgrade, redeemed on the festival platform | SUM https://bancatransilvania.ro/files/app/media/Regulament-oficial/Campanie/2025/BT-Pay-X-Beach-Please.pdf |
| 6 | BT Pay & Beach, Please! 2026 (8 to 12 July) | bank | adult opens a current account in BT Pay and enters a campaign code given on site | 900 top-up vouchers of 70 lei, as scratch cards | SUM, bank PDF (URL in NOTE 42) |
| 7 | BT Pay Kiddo | bank | bank-side, after ticket purchase | 100 lei cashback, unique code, up to 2,000 people | SUM, NOTE 42 |
| 8 | "Flash challenge in festival" 2026 | bank | unknown (title only) | unknown | SUM |
| 9 | "Pay with BT, win a car", NIBIRU, 28.08 to 05.09.2026 | bank and organiser | card use verified; draw on stage; winner sends ID and tax certificate | car | NOTE 06 (PDF read as images) |
| 10 | BT Pay Galaxia and Nebula X at NIBIRU | bank | unknown (titles only) | unknown | SUM |
| 11 | eMAG Genius, free entry before 19:00 | marketplace | NIBIRU app and site accept login with the eMAG account | gate access | RAW https://nibiru.net/article/emag-nibiru-2026 |
| 12 | Orange, 20% off both properties | telco | inside the My Orange app ("Intră în My Orange") | discount at purchase | RAW https://www.orange.ro/evenimente |
| 13 | Coke on Tour 2026 | drinks brand | brand-side contest | double GA invitations | SUM https://www.coca-cola.com/content/dam/onexp/ro/ro/pdf-files-cc/castigatori-coke-on-tour-2026.pdf |

What the test shows:
- **Document upload appears only in organiser-funded campaigns (1 to 3).** They bring no sponsor money, and the organiser already built its own upload forms for them.
- **Sponsor-funded campaigns (5 to 13) never use a fan-uploaded document.** The bank knows its client, the telco its subscriber, the marketplace its member. Eligibility is settled in the sponsor's system; the festival side only redeems a code, a voucher or a login.
- **Zero cases of a sponsor paying a late fee.** The concept's headline example has no precedent here.
- Limit: bank rulebooks were not readable (403); rows 5 to 8, 10 and 13 rest on search snippets.

## 3. Substitutes

In-house first, which is the hard one:
- **The organisers' own ticketing platform (Event Platform Systems).** Interface text shipped on nibiru.net already contains: "Vouchere", "Vouchere băutură", "Vouchere generale", fields "Valoare", "Tip", "Locație", "Asociat cu: Bilet", an order line "Cod promoțional ({code})", "VIP upgrade", "Extra beneficii", login with eMAG, and a partner block "50 RON discount la orice cazare pe valiza.ro ... Partener Oficial NIBIRU". RAW https://nibiru.net/legal/regulament-campanie . The festival rules define redemption codes received "de la Organizator sau de la alți parteneri" (art. 3.13) and paid upgrades. RAW. So "a perk that lands on the ticket" is an existing rail. The CTO job ad says AI is to be integrated in-house, including fraud detection (NOTE 00, S10).
- **Student Beans**: has a Romania country site. RAW https://www.studentbeans.com/ro/country-links . Whether Romanian universities verify instantly was not tested (needs an account).
- **SheerID**: vendor claims verification "across 190 countries" and methods "authoritative data sources, single sign-on (SSO), email loop, or document review". RAW (vendor claim) https://www.sheerid.com/audience-map/ ; https://sheerid.zendesk.com/hc/en-us/articles/26408738570779-Student-Verification-FAQ . Romania not named on the pages read; price not found.
- **UNiDAYS**: a Romanian login page exists; coverage unconfirmed (SUM).
- **Sponsor fulfilment tools**: Ticket Fairy sponsor deliverables and proof-of-performance report, SponsorCX (NOTE 31-C; vendor claims).
- **Cashless bonus credit**: a vendor blog describes bonus credit that "can be subsidised by the payment sponsor". RAW (vendor blog) https://www.ticketfairy.com/blog/cashless-with-confidence-how-festivals-monetise-payments-with-co-branded-wristbands-tap-to-pay-incentives-fee-share-deals.md . Already done locally: campaign 6.

## 4. The uncomfortable question

Yes. A sponsor perk today = sponsor checks its own customer, hands out codes, the EPS platform redeems them as a promo code, upgrade or voucher, and an export of redeemed codes is the sponsor report. The organisers ran at least nine such campaigns in two seasons without this product. Student checks can go to Student Beans or SheerID, or stay on the existing in-house form. What existing tools do not cover: one record of rules per campaign checked against the festival rulebook (the Black Friday mismatch, the 75 lei versus 15 EUR fee difference), and a uniform redemption report per sponsor. That is a module, not a company.

## 5. Money

- Flow: sponsor pays the organiser entity under a sponsorship contract; the organiser waives or credits its own fee, upgrade or voucher. The fee is the organiser's own price (invoiced by Beach Please Festival S.R.L., art. 4.11), so "the sponsor pays it" is a price line in a contract, possibly bought in bulk below face value.
- Risk of no new money: sponsors may fund perks from the budget they already spend there (cannibalisation). Unknown.
- Late fees also exist to push fans to check in early; a sponsor cancelling them weakens that purpose.
- Who pays the team: only the organiser (a platform feature) or EPS. A cut of sponsor budgets is unproven.
- To size it, the organiser would have to supply: late fees charged per edition; invitation registrations (art. 4.10: sponsor prize winners still pay 10 or 15 EUR); codes issued versus redeemed in the bank campaigns; value and renewal of sponsor contracts; hours spent per campaign on rules, forms and manual checks. None is public.

## 6. Legal flags

- Draws need notarised rules; threshold or first-come perks without a draw fall outside art. 41 of OG 99/2000; prizes above 600 lei carry 10% withholding (NOTE 43, RAW there).
- Photos of ID, student cards or card statements: data minimisation, national identification numbers, retention, never collect card numbers **[verify]** (GDPR art. 5, Legea 190/2018; not opened today).
- Minors: entry from 14, about a fifth of the 2025 audience aged 16 to 17 by the CEO's statement (NOTE 42); alcohol and bank sponsors need age gating **[verify]**.
- Per-redemption reports to a sponsor are a personal data transfer; aggregated counts are safer **[verify]**.
- A sponsor advertising that it pays a penalty fee draws attention to the fee itself (consumer-law scrutiny of the fee **[verify]**).
- Rules art. 3.12: tickets in promotions only with the organiser's prior written consent. RAW.

## 7. Demo, three minutes

Real: AI turns a five-line brief into a campaign record and draft rulebook; flags clashes against the real public rules (art. 3.12, 4.10, the fee mismatch); checks a specimen student card made by the team; shows a report screen.
Simulated: the sponsor, the ticket platform write (voucher on a ticket), payment, fraud signals, redemption volumes, any real fan document.

## 8. Strongest surviving version

A campaign desk inside the ticketing platform, not a standalone product. One data record per partner campaign; AI drafts the rulebook and flags clashes with festival and resort rules before publication; rewards go out through the existing codes, upgrades and ticket-linked vouchers; eligibility comes from sponsor-issued codes or account login, with document upload kept only for organiser-funded campaigns; each sponsor gets an aggregated redemption report. First sponsored items with a documented price: the registration fee on sponsor-won invitations (10 or 15 EUR) and Fast Lane (10 EUR).

## Not covered

Bank rulebook texts (403); whether EPS vouchers can already be issued in bulk to a sponsor's code list; Student Beans and SheerID behaviour for Romanian universities; fan complaints about late fees (one search, nothing); sponsor-side interviews; two searches left unused.
