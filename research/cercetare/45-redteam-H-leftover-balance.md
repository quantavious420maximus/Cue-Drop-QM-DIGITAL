# 45. Red team, concept H "Restul" (leftover balance becomes group credit)

Run date 2026-11-25. Role: refute. Searches used: 9 of 12. "Raw" = seen in raw page text via curl today; "summary" = as summarised by the search tool.

Verdict: **build_as_feature_of_something_else** (one button in the festival's existing account portal, festival only). As a standalone product with a cross-company wallet and "AI offers": drop.

## 1. Premises checked

P1. Both brands publish refund windows and procedures, with contradictions. **Holds.**
- Beach, Please! rules art. 14.10 to 14.17 (official rules, raw, https://beach-please.ro/rules?lang=ro): on-site refund until 12.07.2027 05:00, booths 12.07.2027 12:00 to 20:00; online requests 12.07 to 17.07.2027 23:59; bank transfer by 15.08.2027; cash cap 1,500 RON; requests after the deadline "nu mai sunt luate în considerare"; the 3% top-up fee is never refunded.
- Refund policy page (official, raw, https://beach-please.ro/refund-policy?lang=ro): Monday 08:00 to 21:00; online 13 to 18 July, button from 14 July.
- NIBIRU returns page (official, raw, https://nibiru.net/legal/politica-de-rambursare): max top-up 3,000 RON, cash refund cap 1,500 RON, refund until 3:00. NIBIRU rules art. 2.52 (official, raw, https://nibiru.net/legal/regulament): 5,000 RON for both.

P2. "The resort's FAQ says refunds can take until 1 October" is evidence for this concept. **Does not hold.** The FAQ answer (official, raw structured data, https://nibiru.net/intrebari-frecvente) sits next to the cancelled-event question, speaks of an operator and an order number, and concerns ticket refunds. It says nothing about card balances. Card balances at NIBIRU are refunded in cash on site the same night (returns page above).

P3. There is a leftover balance at the resort to convert. **Mostly does not hold.**
- NIBIRU FAQ (official, raw): "Poți plăti direct cu cardul bancar"; the NIBIRU card exists for visitors who hold cash. Rules art. 2.51 (raw): the card is handed out against cash plus a 5 RON deposit and is returned on leaving.
- So the resort balance is cash-loaded, on a returnable card, with no published link to an online account and no online refund. There is no identified fan to send an offer to, and card payers have no balance at all. What share of resort spend goes through the NIBIRU card is unknown (measure: cashless system export).

P4. Festival and resort are run by different companies of the same group. **Holds, and it is a problem, not an asset.** Festival organiser: Urban Nights S.R.L.; top-up fee invoiced by Beach Please Festival S.R.L. (rules art. 14.2, raw). Resort operator: Live Events Operations S.R.L. (NIBIRU rules art. 1.2, raw). Film tickets are sold by cinemas, not by the group (file 08). Credit issued by one company and spent at another is exactly the case payment law looks at (section 4).

P5. Converting keeps money that would otherwise leave. **Unknown, possibly the reverse.** Under the festival's own rules, balances not claimed by the deadline are simply not refunded, and on-site top-ups cannot be refunded online at all (art. 14.15, raw). Unclaimed money already stays with the organiser at zero cost. A conversion offer only gains cash from fans who would have claimed; for fans who would have forgotten it creates a liability plus a bonus where none existed. The split between the two groups is not published.

## 2. Real test (about 20 minutes, public data)

What was read: the five official pages above, raw. Then a search for published figures and vendor practice.

Findings:
- Unclaimed balances, published figures: one anonymous UK organiser told Resident Advisor that on average 16 percent of refunds go unclaimed, worth GBP 50,000 to 100,000 for them; RA says a Glownet document sells this to promoters as a benefit, and Glownet's spokesperson says it encourages donating unclaimed funds (press, raw, 2023-12-06, https://ra.co/news/78973). A promoter blog cites "around 11%" from an unnamed case study (vendor blog, summary, https://www.ticketfairy.com/blog/cashless-with-confidence-how-festivals-monetise-payments-with-co-branded-wristbands-tap-to-pay-incentives-fee-share-deals). No audited dataset found. No Romanian figure found.
- "Keep it for next time" at vendors: none found. Wacken states the credit cannot be used the following year and offers a donation to its foundation (official festival page, summary, https://s.wacken.com/en/tickets-shop/cashless-payment). Weeztix (Weezevent group) lets visitors request refunds or donate leftover balance from the online account (vendor claim, raw, https://weeztix.com/cashless-payments). Brutal Assault lets fans leave the balance to the festival or a cause (official, summary, https://brutalassault.cz/en/a/678/refunds-launched). Untold: online refund from 15 lei, paid within 14 days (press citing the festival, raw, https://economedia.ro/?p=364651).
- Reading of the result: the industry's options are refund, donate, or forfeit. Rollover is absent. That can mean a gap, or that operators see no gain over breakage and some legal exposure. The test cannot tell which.
- Credit-with-bonus precedent: Live Nation's 2020 plan offered 150% credit instead of a refund (press, summary, https://www.rollingstone.com/pro/news/live-nation-tickermaster-refund-policy-990053/). The "86%" uptake figure returned by the search is not verified and may refer to fans keeping tickets for rescheduled shows [verify].

The test showed nothing on: the group's actual unclaimed amount, the refund request rate, the size of an average leftover.

## 3. Could existing tools do this today? Yes.

- The festival's own account portal (account.beach-please.ro, operated on the platform of Event Platform Systems, the group's ticketing operator per file 04) already replaces the "Top-up" button with "Solicită rambursare" during the window (rules art. 14.14, raw). A second option on that screen, "use it as a discount code on a 2027 ticket", is a feature of that platform, built by the team that owns it. NIBIRU's CTO job ad says the platform is live for both brands with AI planned for pricing and recommendations (file 00, M8).
- Without any wallet: the existing ticket shop's promo codes plus an e-mail to fans with an online-loaded balance, sent before the refund button appears.
- Off the shelf: Weeztix/Weezevent online account (refund or donate), any gift-card module of a shop platform for merchandise.
- The operator panel "kept versus refunded, liability per company" is a finance report on the cashless export.

## 4. Law (flags, not advice)

- Limited network exclusion, EU text: PSD2 art. 3(k)(i) covers instruments usable "only in the premises of the issuer or within a limited network of service providers under direct commercial agreement with a professional issuer" (directive text, raw, legislation.gov.uk mirror https://www.legislation.gov.uk/eudr/2015/2366/article/3/adopted; EUR-Lex not reachable by curl).
- EBA Guidelines EBA/GL/2022/02, guideline 2.1 (official, raw PDF, https://www.finanssivalvonta.fi/contentassets/fe9063c85d0a4a48bd8a155055c99c43/2022_2_en_final-report.pdf): criteria include a direct contract between issuer and each provider, a stated maximum number of providers, and a "common brand that characterises the limited network". Guideline 6.2 and 6.8: notification once transactions exceed EUR 1 million in 12 months, counted per issuer across all its instruments.
- Romania, Law 209/2019 (text as reproduced by CSALB in 2020, raw PDF, https://csalb.ro/wp-content/uploads/2020/01/legea-nr-209-2019-privind-serviciile-de-plata-si-pentru-modificarea-unor-acte-normative.pdf; consolidated version [verify]): art. 4(1)(k) is the exclusion; art. 105(1)(b) limits it to a chain of retailers that operate "sub aceeași marcă cu emitentul" or have centralised management and unitary practices with the issuer; art. 106 requires asking the National Bank's opinion above EUR 1 million in 12 months. Beach, Please!, NIBIRU, a label shop and cinemas are different brands and companies. The festival's existing wristband may already be near or above that threshold; whether an opinion was requested is unknown.
- If the exclusion fails, the credit is electronic money: redeemable on request at any moment at par (Directive 2009/110/EC art. 11(2), raw, https://www.legislation.gov.uk/eudr/2009/110/article/11/adopted). That destroys the "kept money" logic.
- Consumer side: German consumer association vzbv warned ten festival organisers and sued one over chip fees and amounts withheld from remaining credit; courts in Berlin and Bochum ruled against fees and minimum payout amounts, decisions not final (press, raw, 2025-07-23, https://heise.de/-10497638). Not Romanian law, but it shows the direction.
- [verify] on official texts, not confirmed today: Romanian unfair-terms law (Law 193/2000) applied to forfeiture deadlines; unfair commercial practices rules applied to a pre-selected or AI-personalised "convert" default; VAT treatment of a multi-purpose voucher; who holds the liability when issuer and acceptor differ; GDPR basis for profiling fans to choose an offer; status of the EU payment services reform.

## 5. Money path

Fan money already sits with the festival organiser. Gain = cash not paid out to fans who would have claimed, minus bonus cost, minus margin on goods later bought with credit, minus new liability for fans who would never have claimed. To size it: total top-ups, online versus on-site share, leftover at close, amount refunded on site, amount refunded online, amount unclaimed, repeat-attendance rate, ticket margin. None is public. A vendor fee to the team would be a share of an uplift nobody can yet show.

## 6. Demo

Real: nothing of the money flow. The team has no access to the cashless system or accounts.
Simulated: wallet, balances, the offer screen, the operator panel, the forecast, every number. "AI chooses the offer" has no training data; it would be a rule with a label.
Real and showable: a side-by-side of the two official refund calendars and the six-day online window.

## 7. Strongest surviving version (festival only)

A single extra choice on the existing refund screen, festival brand only, same issuer: "keep X lei as a discount on your 2027 pass" at par or with a small fixed bonus, shown equally beside the refund button, refundable until used. No cross-company credit, no resort, no personalised offers. It belongs inside a wider post-event module (refund status, clear deadlines, one calendar), where the measurable gain is fewer refund transfers and earlier 2027 ticket sales. Needs one number first: the share of leftover that is claimed today.

## Not reached

Romanian consolidated statutes on legislatie.just.ro; National Bank register of excluded issuers; any Romanian figure on unclaimed balances; IFRS breakage accounting.
