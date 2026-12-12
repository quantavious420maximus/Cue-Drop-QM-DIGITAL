# 32 - Product ideas, audience-facing lens (independent ideator)

Run date: 2026-11-25. Role: independent product ideator for HACKSTAGE (24-hour in-person hackathon, Bucharest, 7 December 2026, demo 8 December: H1).
Lens: products a fan, an artist or a creator opens directly, that a jury member can try on their own phone inside a three-minute demo.

## 0. How to read this file

- Ids such as L1 or I5 point to 00-evidence-digest.md in this folder.
- "Notes NN" points to a notes file in this folder that I read in full. I read five (the limit): 20, 05, 04, 23, 21. I did not read 01 to 03, 06 to 12, 22 or 24. Whatever I say about NIBIRU, Selly Media Network, Vidra, WBT, The Drop and brand partnerships rests on the digest alone.
- "Opened today" means I fetched the page on 2026-11-25 through a fetch tool that returns a model-made summary. Wording and figures should be re-read on the page before they go into a pitch.
- "Search summary only" means seen in a search result and not opened: a lead, not evidence.
- "My inference" and "hypothesis" are mine and have no source.
- No number in this file is estimated by me.
- I downloaded no file. The CREDIDAM Excel lists, the CREDIDAM procedure document and the UCMR-ADA lists were NOT opened, because downloading a file needs the user's explicit permission and a sub-agent cannot ask for it. The most important check for concept 1 is therefore still open (section 5).

## 1. What the evidence says under this lens

1. The strongest fan-facing evidence is about one situation: something changes late and each fan has to work out alone what it means for them. L1, L2 and L3 are real events in three consecutive editions. L6 shows the festival app carrying wrong festival days and wrong line-up data during the 2026 edition. D1 and D2 show that even the refund hours and the refund window differ between two official pages.
   Discipline: the D items prove inconsistency, not harm. The harm side is thin: press says some fans left before learning of the change (notes 05), one app review complains about wrong data (notes 04). No complaint counts exist anywhere in the run.
2. The artist-facing evidence with the cleanest "type it on your phone" test is I5: collecting-society lists that performers are expected to check by hand. I opened the CREDIDAM page today and it matches the digest: downloadable Excel lists, no search tool visible.
3. The only organiser-specific hook for a generative, shareable product is C9 (the label's founder on AI voice tests and a database of scanned voices and faces for material the artists would approve). That is a stated direction, not a documented pain.
4. Fan growth and fan data tooling is crowded (X7; kill list in notes 20): dashboards, presale pages, fan CRM and smart links all ship, many with an AI agent. What notes 20 leaves open is consent that belongs to the organiser, captured around the ticket. I use that as a side effect of concept 2, not as a concept of its own.
5. H5 is one comparable event. HACKSTAGE itself publishes no criteria and no jury (H2). I treat "audience-facing wins" as a prior, not as a rule.

## 2. The three concepts

### Concept 1 - Neidentificat: find your recordings on the collecting society's unclaimed lists

One sentence: a Romanian performer types a stage name on a phone and sees which of their recordings sit on CREDIDAM's public lists of unidentified radio and TV plays, with the identification paperwork pre-filled and ready to print and sign.

Evidence
- I5 (digest, level B): repertoire declarations are printed and hand-signed with fixed deadlines; unidentified phonograms are published as Excel lists that rightsholders check by hand.
- Opened today, https://credidam.ro/wp/artisti-interpreti/piese-neidentificate/ : the page links 15 .xlsx files without login. Radio: seven lists dated 15.09.2023, 15.03.2024, 15.09.2024, 15.03.2025, 15.09.2025, 15.03.2026 and 15.09.2026. TV: the same seven dates plus one older unlabeled file whose name points to June 2021. Each list is labelled with the broadcast period it covers, usually two quarters (one label reads as a longer span and may be a typo on the page or in the fetch summary). The page says the lists come from broadcasters' playlists and asks artists to follow a procedure that sits in a linked Word document. The page does not describe the columns of the files and gives no deadline.
- Opened today, https://www.credidam.ro/ : an artist login and a menu entry for unidentified phonograms; no search tool visible; no amounts on the page.
- Opened today, https://ucmr-ada.ro/membri/opere-muzicale-neidentificate/ : monthly lists of unidentified works with download links (file format and login not stated on the page); to claim, a member logs in, identifies the works, then files two declarations signed by hand (one of them by all rightsholders), a score extract and a CD or MP3 per work.
- Notes 21, A5 and A6: CREDIDAM says it is not liable to pay performers who did not register their repertoire (paid notice, 2024-12-09); UPFR posts phonograms without an identified right holder and keeps unclaimed amounts at most 3 years from notification (its 2026 distribution policy, AI-translated English version). A CREDIDAM notice cites a 3-year claim window under the copyright law [verify: no agent checked the statute on an official source].
- Notes 21, E1: no product found that matches a catalogue against these lists and pre-fills the claim.

Who opens it, and when: a recording performer signed to or managed by the group (lead singer, featured vocalist, session musician) or the manager acting for them, on 15 March and 15 September, the two dates each year on which a new list appears, or the minute a colleague forwards the link and says "check your name".

Flow
- Input: stage name plus aliases (legal name, group name, spelling variants), or a public discography.
- Engine: all public Radio and TV lists parsed into one index; names and titles normalised (diacritics, "feat.", word order); fuzzy match on performer, and on title against the discography, with a confidence score; an LLM proposes alias variants and explains each match in plain Romanian.
- Output: matching lines with list date, period and Radio or TV; the identification request pre-filled along the society's own procedure document; an alert when the next list appears. It stops at the printer, because the hand signature is the society's rule.

What already exists, and what is different
- The MLC has a public artist-name lookup over its unmatched recordings (opened today, https://durp.themlc.com/artist-lookup ): type a name; if found, request a meeting to review the recordings. It covers streams and downloads in the United States only and promises no payout.
- SoundExchange search tool and PPL "search and claim": search summary only, not opened.
- Romania: CREDIDAM offers downloads, UCMR-ADA offers identification inside its member platform, UPFR posts lists (notes 21). One Romanian search today returned court decisions and tariff documents, no tool. Absence of a result is weak evidence.
- Royalty and catalogue products (X8; Reprtoir, Curve, Revelator in notes 21) do accounting and statements, not society list checking.
- Different here: Romanian lists, one index across all list dates, matching tuned to Romanian names and broadcaster misspellings, pre-filled paperwork, a watch on the next list. A spreadsheet lookup already gives part of this; the honest claim is "ten minutes instead of an afternoon, and nothing missed because of a typo".

Prototype without privileged access: public files only, open music databases for discographies and aliases, no label system, no society account. Order of work: parse and index (first hours), search and fuzzy matching, result screen, pre-filled form, a statistics page (lines, distinct names, names with the most lines, all computed from the real files).

Strongest reason it fails: nobody knows the money. No page opened by any agent gives counts or amounts, so a hit may be worth very little. A label with tidy declarations may get zero hits for its own roster. If the files hold titles without performer names, matching gets noisy (mitigation: match titles against the artist's discography). The claim still ends on paper. CREDIDAM could add a search box.

Challenge to enter: Tools for Artists & Talents.
Coverage of the other four: Content & Production indirect (the same matcher could check a film's cue sheet against society lists, I6, but nothing shows the group's film arm has that problem). Fans & Audience absent. Brand Partnerships absent. Live & Festivals absent.

Demo moment: a jury member types the name of any performer they work with and gets real lines from the public lists, or an honest zero. Then they change one condition: add an alias or the misspelling a radio log would use, or move matching from exact to fuzzy. New lines appear with the differing letters highlighted and the count changes. Tapping a line opens the pre-filled request. If their name returns nothing, the screen shows the names with the most lines.
Stronger variant of the demo, if the data allows it: a report for the label's whole public roster, prepared during the build from names on the label's public pages.

Who would pay: the label or management company as a service to its roster (managers have little budget for tools: EMMA survey of 330 managers, notes 21 A8). Not sizeable today.

### Concept 2 - PlanB Live: each fan's personal answer when the programme changes

One sentence: when a set moves or an artist drops out, every fan opens one link and sees what changed for their own ticket, which options the organiser has decided to offer, what else it breaks (night train, shuttle), and picks an option with one tap instead of writing an e-mail.

Evidence
- L1 (2026): the headliner missed his night; organisers held back communication while checking; day-ticket holders got three options. Opened today, Euronews Romania 2026-07-10 17:15: use the one-day wristband on another day, convert to a 2027 pass, or ask for a full refund by e-mail if you held that day's ticket and attended. The article gives no address, form or deadline. Organisers say they were told at 21:00 that the artist was on the plane and learned hours later that it could not leave.
- L2 (2024): nothing could be announced until the plane was in the air. L3 (2025): two artists dropped one day before opening. L6: app fixes shipped on day 2 of the 2026 festival for wrong days and blocked wallet buttons; a reviewer reports wrong line-up data.
- D1, D2: refund hours and the refund window differ between the rules and the refund policy. D14: rules can change without notice and carry no version or date.
- I8: Romanian festivals give no refund by default when an announced artist drops out. I7: the consumer authority fined a ticketer in 2024 over refunds for cancelled shows.
- S10: the group's ticketing platform is live for both festivals and the CTO role is asked to bring AI into support, among other things.
- Notes 05: the organisers claimed nearly 30,000 foreign visitors in 2026; CFR added two night trains per night in 2026 (23:20 from Constanta, 03:28 from Mangalia). Notes 04: one support mailbox for everything; the bus page lists return shuttles from 00:00 to 06:00.

Who opens it, and when: the holder of a single-day ticket standing in the crowd around midnight on headliner night, when word spreads that the artist will not play tonight. They tap the link in the festival's Instagram story or scan the QR on the stage screens.

Flow
- Input, typed once by the organiser: the change (artist, old slot, new slot or cancelled) and the options it decides to offer per ticket type.
- Engine: rules kept as data, each value with its clause and source URL; a consequence check against transport times and refund windows; an LLM words every variant in Romanian and English from the same record.
- Output for the fan: what changed, what it means for my ticket, my options, what else is affected, one tap to choose.
- Output for the organiser: live count of choices, a timestamped log of who was shown what, and matching texts for the story, the stage screen and the support reply.

What already exists, and what is different
- The festival's own app has line-up, favourites, reminders, timetable and organiser news (notes 04, App Store release notes). Appmiral and Leap sell timetable CMS, website sync and push (X6, notes 23). Electric Castle's app notified when saved shows begin (notes 23, 2023 article).
- Ticketmaster, page dated 2020-05-01 and updated 2021-01-01, opened today: when an organiser changes an event's status, the buyer is notified and sees the options in the account; organisers decide the refund or credit policy per event. The page covers cancelled, postponed, rescheduled and moved events and says nothing about a single artist dropping out of a multi-artist event.
- Other festivals that offered a menu of options after headliners dropped out: search summary only, not opened.
- Different here: the option menu for a partial change (one artist, one day), chosen in the same link that announces the change; the consequence check (trains, shuttles, refund windows); one record feeding every channel text plus a log; no install; two languages from one fact. It is not a chat box: the card recomputes when a condition changes.

Prototype without privileged access: public line-up and the documented 2026 slot change, the two public rule pages, public train and shuttle times; a few hundred invented tickets and gate scans; the fan picks a ticket type or scans a demo QR. One web app with realtime updates.

Strongest reason it fails: the 2026 options were a goodwill exception while the rules exclude compensation (L1), so the organiser may not want entitlements one tap away. Friction can be deliberate. For holders of multi-day passes, probably the majority (my inference), this is a notification the festival's own app can already send. The real work (who held that day's ticket and was scanned in) sits in ticketing and access data the prototype fakes. It may be a feature of the group's ticketing platform rather than a product.

Challenge to enter: Live & Festivals.
Coverage of the other four: Fans & Audience direct (fan-facing; a fan can opt in to alerts about one artist at the moment they care most, which gives the organiser a consented contact of its own, the gap named in notes 20). Brand Partnerships indirect (a sponsor activation tied to a moved slot could read the same record; nothing shows sponsors ask for it). Content & Production indirect and thin (channel texts from one record). Tools for Artists & Talents absent.

Demo moment: jury member A scans the QR and picks "Thursday day ticket". Jury member B gets the organiser panel and moves the headliner from Thursday night to Saturday 04:00, or switches the refund option off. Within seconds phone A re-renders: the options change, a warning says the extra night train to Constanta passes before the set ends, and the language toggle shows the same facts in English. A taps "convert to next year's pass" and the counter on B's panel moves. Switching A to a 5-day pass removes the options and keeps the consequences.

Extensions that reuse the same rule engine (not part of the 24-hour scope)
- Age as a condition: the jury changes a date of birth and the answer flips between not admitted, admitted with a ticketed parent, admitted with a signed declaration, no declaration needed (rules art. 5.1 to 5.5 in notes 04; D8).
- "Is this official?": a fan pastes an offer or a rumour and gets the answer from the same rule record (D4, D5; the false cancellation rumour of June 2026 in notes 05).

Who would pay: the organiser or its ticketing operator, for fewer messages to the single mailbox, a dated record of what was offered, and more conversions to next year's pass instead of refunds. Unproven: the volume of requests after the 2026 night is internal data.

### Concept 3 - Vocea cu Acord: artist-approved AI voice greetings for fans

One sentence: a fan orders a ten-second personalised audio greeting in an artist's AI voice, and every clip is generated only inside rules the artist set on their own phone (occasions, languages, banned words, daily cap, expiry), carries an AI label and can be revoked.

Evidence
- C9: the label's founder says the company uses AI voice tests and scans artists' voices and faces into a database for future AI-made material that the artists would approve. This is direction, not pain.
- C1: a promo employee promised an influencer a collab post on an artist's profile without asking the artists first. The same control gap, in a non-AI case.
- C2: at The Drop, artists give feedback on every presentation, so approval by the artist is already the working norm.
- H5: at one comparable hackathon the winners were audience-facing generative products.
- No evidence of fan demand. Notes 20 could not evidence superfan spending at all.

Who opens it, and when: a fan on the evening before a friend's birthday, or on the night an artist's single comes out, looking for something to drop in the group chat. Second screen: the artist, at the moment a new kind of use is requested, sets or changes the rules.

Flow
- Input: the fan types a first name and picks an occasion from a menu the artist approved.
- Engine: the request is checked against the artist's rule set (language, occasion, banned terms, cap, expiry); only then a fixed template with the name slot is voiced; the clip gets an AI label and a verification page. Free text is never voiced.
- Output for the fan: a short audio clip with a share link. Output for the artist: a ledger of every use and a revoke switch that kills earlier links.

What already exists, and what is different
- ElevenLabs and Universal Music Group, post dated 2026-09-10, opened today: a multi-year licensing agreement and a fan platform still in development; fans are to co-create remixes, mashups and "personalized vocal experiences"; built on licensed music and artist participation; no detail on artist control or payment; spoken greetings are not mentioned.
- Hooky, article dated 2024-06-05, opened today: artist voice models for music creation; each artist sets approvals, approval times, royalty splits; AI label next to the artist name on streaming platforms; spoken messages are not mentioned.
- Spotify with UMG and UMG with SoundLabs: search summary only, not opened. Paid human video greetings from celebrities: known to me from before, not verified today.
- Different here: spoken personal greetings rather than music creation, template-only generation, the artist's rule set and revoke switch on a phone, Romanian, and a label that says it already holds the scans. Honest reading: the audio is commodity and the gate is easy to copy; the value sits in the roster and in the signed consents, which no outside team has.

Prototype without privileged access: a team member's own voice, cloned with their consent through a commercial voice API, stands in for the artist. No real artist's voice is used. Rule set, ledger and verification page in a hosted database. Pre-generated clips as a fallback for a noisy room.

Strongest reason it fails: no evidence of fan demand, and a synthetic greeting may feel fake to the fans it targets. One bad clip is a reputational incident. Without the label's voice models it remains a demo. Bigger players are moving. Labelling duties for synthetic audio need a legal check [verify].

Challenge to enter: Fans & Audience.
Coverage of the other four: Tools for Artists & Talents direct (the rule set, the ledger and the revoke switch are the artist's tool). Content & Production direct but narrow (an approval step for AI-made material). Brand Partnerships indirect (a sponsored greeting would pass the same gate; nothing shows brands want one). Live & Festivals absent.

Demo moment: jury member A types their own first name, picks a birthday greeting and hears the clip. Jury member B holds the artist's phone and changes one rule: switches English off, adds a banned word, lowers the daily cap to one, or taps revoke. A repeats the request and gets a refusal that names the rule, or reopens the earlier link and sees it marked as revoked by the artist.

## 3. Considered and dropped

1. Digital parental declaration tied to the wristband. Basis: D8, L4; notes 04 (ages 15 to 17 need an original paper declaration that the organiser keeps, signatures are not verified, the form has no field for date of birth, ticket code or wristband); notes 05 (Selly said about 20% of 2025 attendees were minors aged 16 and 17 with parental consent). Dropped as a standalone concept: generic e-signature and waiver tools do the form (not verified today), whether a non-paper original is acceptable is a legal question [verify], and it handles minors' identity data. Kept as an extension of concept 2. It is the most shippable small product I saw, and a team entering Live & Festivals could add it.
2. Creator-side brief check and disclosure helper (C3, C4, C5, I3, I4). Dropped: the evidence is one conference report and one 2023 interview; long payment terms are a power problem that software does not fix (notes 21); the organiser's agency sits on the side that writes the briefs; brand-side platforms exist (X9). I did not check creator-side contract tools.
3. Partner benefit pass, where a fan proves eligibility once (C6). Dropped: real verification needs the partner's systems (retailer, bank), which is privileged access; a screenshot check can be forged.
4. A rules chatbot over the official pages (D1 to D6, S10). Dropped as a standalone: a configured support bot does most of it, and where two pages disagree a bot answers inconsistently. The useful part, rules as data with the clause behind each value, is inside concept 2.
5. A shareable "which festival day is yours" card from a fan's listening. Dropped: no pain evidenced, day tickets for 2027 are not on sale yet (notes 04), and the pattern is familiar (not verified today).
6. A fan-facing test of two cuts or trailers for film (C8). Dropped: I did not read the Vidra notes within the five-file limit, and a vendor already sells test screenings (usheru, notes 20).
7. An approval inbox for promises made in an artist's name, without the voice product (C1, C2, C9). Dropped as a standalone: it is an internal workflow tool, which this lens ranks low. Its core is inside concept 3.

## 4. Ranking

1. Neidentificat. Real public data, a true personal result for whoever types a name, nothing simulated, online the morning after the demo, and I found no local product. Narrowest coverage of the three and unknown money.
2. PlanB Live. Strongest evidence (three editions, level A) and widest coverage, and the story is the organisers' own. It needs invented tickets, the organiser's willingness to state options in a tool, and it overlaps with what festival apps and large ticketers already do in part.
3. Vocea cu Acord. Most shareable and closest to what won at the comparable event. Weakest evidence, dependent on voice models and consents that only the label has.

The first two are close. If the jury weighs reach across the five challenges, concept 2 is the safer choice. The test in section 5 decides between them cheaply.

## 5. The assumption that would sink the top choice, and the cheap test

Assumption: the public CREDIDAM lists contain recordings by artists the jury cares about, identifiable by performer name or by title.

If false (files with no usable performer or title data, or lists dominated by repertoire no local artist recognises), the demo returns zeros and the concept is dead.

Test, about ten minutes, needs only a browser:
1. Open the latest Radio list linked on https://credidam.ro/wp/artisti-interpreti/piese-neidentificate/ (the file name shown by the fetch was Iun-2026-RADIO.xlsx).
2. Read the column headers: is there a performer column, a title column, anything like plays or duration?
3. Search ten names from the label's public roster and ten well-known Romanian performers.
4. Count the hits. Zero for both groups: drop the concept and move concept 2 to first place. Hits for the roster: this is the pitch.
Also worth five minutes: read the linked procedure document to see what the identification request must contain.

For concept 2, the equivalent assumption is that handling the 2026 options was a real load and that the organiser would state options in a tool. Test: ask in the HACKSTAGE Discord or at the mentor session how many requests the support mailbox received after 9 July 2026 and how the three options were processed; as a public proxy, read the comments under the festival's posts of 9 to 11 July 2026 and count questions about day tickets.

## 6. Open questions for the main session

- Concept 1: columns and content of the lists (the test above); what the procedure document requires; whether the UCMR-ADA lists download without login; the claim window [verify on an official legal source]; whether neighbouring-rights agencies already check these lists as a service (not searched).
- Concept 2: whether day tickets will exist in 2027; whether the festival app pushed the 2026 change; whether the organisers will share any ticket or schedule data at the event.
- Concept 3: whether any artist has signed a voice consent; what the label means by approval in practice; labelling duties [verify].
- All three: the jury and the criteria are unknown (H2). The Discord rules channel was not read by any agent (H4).

## 7. Pages opened today

| URL | Publisher | What I took from it |
|---|---|---|
| https://credidam.ro/wp/artisti-interpreti/piese-neidentificate/ | CREDIDAM | 15 .xlsx lists, no login, no column description, procedure in a linked document |
| https://www.credidam.ro/ | CREDIDAM | artist login, menu entry for unidentified phonograms, no search tool visible, no amounts |
| https://ucmr-ada.ro/membri/opere-muzicale-neidentificate/ | UCMR-ADA | monthly lists, claim steps, hand signatures, no deadline stated |
| https://www.euronews.ro/articole/selly-explica-de-ce-playboi-carti-nu-a-ajuns-la-festivalul-beach-please-2026-vrea | Euronews Romania, 2026-07-10 | the three options, refund by e-mail with a condition, the 21:00 timeline |
| https://durp.themlc.com/artist-lookup | The MLC | artist-name lookup over unmatched recordings, United States only |
| https://blog.ticketmaster.com/refund-credit-canceled-postponed-rescheduled-events/ | Ticketmaster, 2020-05-01, updated 2021-01-01 | options shown in the account when the organiser offers them; nothing on line-up changes |
| https://elevenlabs.io/blog/umg | ElevenLabs, 2026-09-10 | licensed fan platform in development |
| https://www.digitalmusicnews.com/2024/06/05/hooky-voice-ai-launch-features/ | Digital Music News, 2024-06-05 | artist-set rules for voice models |

Seen in search summaries only, not opened: SoundExchange search tool pages; a third-party guide describing PPL's search and claim; consumer guidance on festival line-up changes; two festivals that offered option menus after headliners dropped out; Spotify with UMG; UMG with SoundLabs.

## 8. Queries run (4 of the 5 allowed)

1. artist-licensed AI voice clone personalized fan messages platform label partnership consent 2026
2. search unclaimed royalties by artist name tool neighbouring rights unidentified recordings list SoundExchange PPL lookup
3. festival headliner cancelled day ticket holders choose refund or exchange self-service portal ticketing platform lineup change options
4. CREDIDAM fonograme neidentificate verificare prestații artistice neidentificate procedură artiști interpreți cum revendici

## 9. Dead ends

- No file was downloaded (see section 0), so the content of the CREDIDAM and UCMR-ADA lists is unknown to me.
- Query 4 returned court decisions and tariff documents; nothing on a tool or on how a performer claims.
- Query 3 returned general consumer guidance; the two festival examples come from the search summary and were not opened.
- Query 1 found no product for spoken personal greetings in a licensed artist voice. One search is weak evidence of absence.
- No opened page contained text addressed to an AI or to an automated reader. The search tool appends a reminder to list sources; that is tool output, and the sources are listed above.
- I did not read notes 01 to 03, 06 to 12, 22 and 24, so ideas that depend on them (NIBIRU operations, film production, brand partnerships, the label's internal process) are under-represented here.
