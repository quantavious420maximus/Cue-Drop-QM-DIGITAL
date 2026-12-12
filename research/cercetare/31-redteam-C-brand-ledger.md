# 31. Red team: Concept C, brand ledger across properties

Research date: 2026-11-25. Role: disprove the concept, not improve it. Challenge: Brand Partnerships.

Concept as given: one record per brand deal across the group properties (festival, resort, creators, artists, film); contract or campaign-rule promises extracted into deliverables with owner and due date; proof collected (post links, photos, scans); every sponsored post checked for the advertising label and other Romanian disclosure duties; a sponsor recap generated. Users: brand-partnership team, talent agents, sponsor managers on the brand side.

Verdict in one line: do not build it as a standalone ledger; one narrow part survives as a module (a Romanian pre-publication check for sponsored video, tied to a deal and deliverable record). Structured verdict: build_as_module.

## 0. Limits of this run (read first)

- Reading levels used below. MV-image = I read the page images of the PDF myself. MV-text = I read raw text extracted locally (pdftotext) from the PDF copy that the fetch tool saved. AO = opened through the fetch tool, which summarises, so wording and figures may be slightly off. SN = search snippet only, a lead and not evidence.
- 13 of the 15 allowed searches were used. Everything else was opened from known addresses.
- No creator, artist or channel was looked up, audited or assessed. Nothing below says anything about any individual's compliance.
- I am not giving legal advice. Where the legal reading matters (who is in scope, whether a platform label satisfies the code), it is flagged as needing counsel.
- No page I opened contained text aimed at an AI reader. The Revista Biz CNA article that file 22 flagged for embedded instructions was not re-opened.

## 1. Cheap real test: the official texts

### 1.1 CNA Decision 116/2026 (official text opened: yes)

Sources: the decision PDF on media.cna.ro (43 pages, file created 2026-08-31; arts. 27 to 53 read as page images, key numbers cross-checked in extracted text); the CNA question-and-answer document dated 16 November 2026, posted on cna.ro on 24.11.2026 (42 pages, 73 questions, all read as page images); the CNA press release of 02.09.2026 (AO).

Identity of the act. Decision no. 116 of 24 February 2026 on the procedure for licensing, authorising and notifying audiovisual media services. Published in Monitorul Oficial, Part I, no. 718 of 28 August 2026. In force 30 days after publication, 27 September 2026 (header of the CNA copy; art. 52). [MV-image]

What it is. A procedural act. Title II chapter III creates a notification procedure for channels on video-sharing platforms that function as on-demand audiovisual media services. It contains no rule on how advertising must be labelled. The Q&A states that the decision does not regulate influencer activity as such and does not turn every creator into a provider. [MV-image]

Who must notify. Any natural or legal person holding editorial responsibility for a channel (art. 34) that meets ALL of the following. [MV-image, arts. 33 and 36]
- Art. 33 criteria: (a) commercial activity; (b) editorial responsibility and control over selection and chronological ordering in catalogue or playlists; (c) viewing on individual demand at a time the viewer chooses; (d) main objective is providing programmes or videos to inform, entertain or educate; (e) delivered through a video-sharing platform.
- Art. 36 conditions: (a) the platform is accessible to the public in Romania; (b) the content can be accessed by and is addressed to the public in Romania and Romanian citizens abroad; (c) at least 100,000 followers or subscribers, on one platform or summed across platforms; (d) at least 24 audiovisual materials uploaded in the last 12 months; (e) the user obtains money, products or services, or a benefit for self or a third party, from uploading or generating the videos.
- Public institutions presenting their own activity are out (art. 34(3)).

How CNA reads the thresholds (Q&A, MV-image).
- The 100,000 figure counts followers or subscribers, not views (Q5). It is summed for the same channel across platforms (Q4) but separate accounts on one platform are not summed (Q2, Q6). The number shown by the platform is used; fake or duplicate followers are not deducted (Q61).
- Short clips count toward the 24 (Q57); live streams count if they stay available afterwards (Q58); stories and other temporary material do not count (Q59); photos and static posts are outside the decision (Q14). The same clip re-posted counts once (Q60).
- No minimum income (Q11). Barter counts as a benefit (Q52). Discount codes, affiliate links, donations and product placement can count depending on circumstances (Q53). Promotion of one's own business or activity is not treated as monetisation (Q17, Q18).
- Who files depends on who provides the service and holds editorial responsibility, not on who collects the money (Q20, Q24). One notification per channel (Q22); one notification and one notice for the same service on several platforms (art. 41(2), Q37).
- Marketing or management agencies working with creators: asked whether they have obligations of their own, the answer is the single word "Nu." (Q21).
- CNA will not confirm for an individual whether they are in scope (Q13) and will not help fill in the form (Q39).

By when. [MV-image]
- Anyone who already qualified at entry into force: within 60 days (art. 50(2)); the Q&A gives the date as 26 November 2026. That is one day after this note and 11 days before the hackathon.
- Anyone who qualifies later: at the moment the criteria and conditions are met (art. 37; Q42). Trade press reported "30 days" for later cases (file 22, A9); the official text does not say that. The 30-day term is for reporting changes (art. 43).

What is filed and how. Standard form in Annex 5, contact declaration in Annex 3, plus identity or company documents and, for natural persons, the single tax return for income from posts (art. 38). Sent in one e-mail to the CNA address with a qualified electronic signature, or on paper at the CNA office, by post or courier (Q32 to Q35, Q67). A scanned hand-signed form by e-mail is not accepted (Q34). There is no dedicated online platform (Q32). [MV-image]

After notification. The provider must show a contact e-mail address on the channel (art. 42) and report any change in the filed data within 30 days (art. 43). CNA does not approve material before publication (Q43). CNA keeps a public register and a list of platform-channel providers on its site (art. 48); the Q&A says the published fields are channel name, name of the person or persons with editorial responsibility and channel address (Q51). [MV-image]

Sanctions. The decision sets none itself. Art. 49 sends to arts. 90 and 91 of the Audiovisual Law 504/2002 (with one exception, for art. 9(4) and (5) in the licensing part, which is sanctioned under a different act). [MV-image]

### 1.2 The sanctions behind it: Law 504/2002 (official consolidated PDF on media.cna.ro, text as of 19.10.2026, MV-text)

- Art. 90(1)(k): providing a media service without a licence or without the notification of art. 74(5) is a contravention. Art. 90(1)(c): audiovisual commercial communication with disguised advertising content. Art. 90(1)(g): breach of the listed articles on programme content and commercial communications.
- Art. 90(2): fine from 22,000 lei to 440,000 lei. Art. 90(3): where the Council finds the effects minor, it issues a public summons to comply instead.
- Art. 91: breach of listed provisions and of the Council's normative decisions (the code is one) leads first to a summons with conditions and deadlines; if not complied with or repeated, a fine from 11,000 lei to 220,000 lei.
- The amounts carry the note that they were changed by Government Decision 830 of 16.10.2026 (M.Of. 871 of 19.10.2026), so any figure quoted from older commentary is out of date.
- Art. 42^8: platforms under Romanian jurisdiction must offer a function for uploaders to declare commercial communications and must inform viewers when declared. Art. 42^9: where platform content breaches arts. 42^7 and 42^8 and no other effective means exists, CNA can ask the platform to remove content, restrict access, show a warning or disable the user's account for up to 12 months.
- Whether failure to file the new platform-channel notification is pursued under art. 90(1)(k) or under art. 91 is a legal question I did not resolve.

### 1.3 Where the labelling duty actually sits: the Audiovisual Code, Decision 573/2025 (official consolidated PDF on media.cna.ro, text as of 11.12.2025, 65 pages, MV-text)

- In force since 7 August 2025 (page header and CNA page, AO). The code's commercial communication rules apply correspondingly to on-demand services delivered by any means (art. 113(5)).
- Art. 114: videos that an on-demand provider uploads or generates on its own channel and that contain advertising must carry (a) the written mention "Acest program conține publicitate", shown at the start for at most 5 seconds, and (b) a statement in the description that the video contains advertising.
- Art. 119: same structure for sponsorship, with its own fixed mention, shown at the start, during and/or at the end, at most 5 seconds, plus the description.
- Art. 123: same for product placement, mention shown at the start, during and at the end, at most 5 seconds, plus the description.
- Art. 131: providers must tell the public when their videos contain commercial communications promoted, sold or organised by the platform itself.
- These duties bind the provider, that is the channel holder who qualifies as an on-demand service. They are not addressed to the advertiser, the agency or the talent manager.
- Open legal point, not resolved here: whether a platform's own paid-partnership label satisfies art. 114, given that the code fixes Romanian wording, position and duration.

### 1.4 ANPC and the 2026 sweep (official release opened: yes, AO with short literal checks)

- ANPC release of 02.07.2026, title about irregularities in marking commercial content at some influencers. ANPC took part in an ICPEN sweep from 23 March to 8 April 2026 alongside 20 other consumer authorities. It reviewed 10 influencers in Romania. All published commercial content. For some, advertising or collaborations were not marked consistently, and marks were often not prominent. 70% of those who used AI-generated or AI-modified material did not say so. Globally: 228 influencers, 92% published commercial content, about one in five marked it properly.
- What the release does NOT contain: no legal act cited, no description of how a post must be marked, no selection criteria or platforms, no sanction, no follow-up, and no mention of brands, companies or agencies. The line that companies share responsibility, which appeared in a search summary of press coverage, is not in the release.
- ICPEN news item of 30 June 2026 (AO): 20 agencies, 228 influencers, 92%, one in five consistent; 69% of those using AI content did not disclose it. Small inconsistencies between the two official texts (20 agencies against "20 other authorities"; 69% against 70%, the latter tied to the Romanian sample). These prove only the inconsistency.

### 1.5 Corrections to the working evidence

- Digest I4 is right that larger commercial channels must notify, but the decision is not a disclosure rule and puts no duty on the brand-partnership team or the talent agency (Q21).
- The duty with daily operational weight is the code (arts. 114, 119, 123), in force since August 2025, and it binds the channel holder.
- C4 (2023 interview: brands decide whether content is labelled) predates both texts.
- I3 (ANPC) is a finding about 10 accounts with no enforcement announced.

### 1.6 What a tool can check from public posts alone, and what needs contracts

Checkable from public data:
- Threshold screening for art. 36(c) and (d): follower or subscriber counts per channel summed across platforms, and the number of distinct videos in the last 12 months.
- Art. 42: whether a contact e-mail address is visible on the channel.
- Art. 114, 119, 123 part (b): whether the description or caption states that the video contains advertising, sponsorship or product placement (text match).
- Art. 114, 119, 123 part (a): whether the fixed written mention appears on screen in the first seconds (frame capture plus text recognition). Feasible, but needs the video file.
- Platform label: Google's API reference documents a field on the video resource that is true when the content uses paid product placement (opened; the page does not say which request part returns it or whether a plain API key suffices). Meta's developer blog of 22 April 2026 says third-party tools can now publish Instagram posts, Reels, carousels and Stories with the paid-partnership label already set; nothing I opened documents a way for a third party to read that label on someone else's post.
- Presence in the CNA list of notified platform channels: not possible today. I found no such list on cna.ro (the registers page dates from 18.03.2026; the published notice lists dated 17.03, 13.05 and 17.08.2026 are for classic on-demand services, SN for the last point).

Needs contracts or other private data:
- Whether a given post is commercial at all (payment, barter, codes). Without the deal list a tool can only guess; HypeAuditor sells exactly such a guess as "likely sponsored".
- What was owed: how many posts, which formats, which dates, which mandatory mentions. This is the fulfilment side and it is invisible from outside.
- Who holds editorial responsibility and who is the provider (creator, creator's company, label), which decides who must notify.
- Whether a notification was filed, until CNA publishes its list.
- Whether the brand approved or controlled the content; exclusivity and usage rights.
- Stories that have already disappeared: proof must be captured at posting time.

## 2. Substitutes (opened today unless marked)

| Product | What its own page says | Not on the page | Closeness |
|---|---|---|---|
| Ticket Fairy, sponsor deliverables and proof | Each promise becomes a deliverable with owner and due date; an AI assistant reads the signed agreement and suggests deliverables for checking; proof as on-site photo with time, post link, figure or file; done items without proof stay flagged; proof-of-performance report per sponsor with deliverables, daily attendance, activation scans, reach of posts naming the sponsor, tracking-link sales; copy to next edition; AI drafts renewal e-mails. Included on every plan including Free; money comes from ticket fees. | Multi-property or portfolio view; creator posts as such; any disclosure or legal check; named customers; Europe. Scans and tracking-link sales imply its own ticketing. | covers_a_part (the whole ledger loop) |
| SponsorCX (home and property product pages) | AI structures agreements and links them to inventory; tasks and timelines created automatically; mobile app to capture photos and activation details linked to sponsor, agreement and event; partner portal; reporting for recaps and renewals; CRM, e-signature, mail, calendar and accounting sync. A testimonial praises an AI deal extractor. | Social post tracking, creator deliverables, disclosure checks, pricing, any music or festival customer. | covers_a_part |
| Airtable use case, partnership tracking for sports and entertainment | Commitments from pitched to owned to fulfilled; linked deliverables with status; automation opens a proof-of-performance recap when a deliverable is fulfilled; Monday digest of at-risk commitments; AI fields triage risk, summarise partnership health and draft the recap narrative; stakeholder interfaces. | Contract ingestion; creator posts; disclosure; pricing; a named customer. | covers_a_part (tracking and recap by configuration) |
| KORE Intelligence, Two Circles | Audience Intelligence and Partnership Intelligence with AI; sports and entertainment logos. | Pipeline, contracts, fulfilment, proof, recaps, social deliverables, compliance. | adjacent |
| CreatorIQ (home, brand safety, governance pages) | SafeIQ analyses video, audio and text frame by frame against a brand's standards, with lookback before activation and monitoring of active partners; governance page lists audit trail, role management and customisable workflows for vetting, compliance and activations; analytics agent; MCP and API. | Advertising-label or disclosure checks; any advertising regulator; contract-to-deliverables tracking; pricing. | adjacent (the technology could do it; the pages do not claim it) |
| Traackr (home, tracking page) | Briefs, content approvals, content tracking, product seeding, global payments, AI strategist that turns a brief into a shortlist and writes reports. | Sponsored-content detection, disclosure or regulatory monitoring, contracts. | adjacent |
| Kolsquare (pricing, responsible-influence page) | Enterprise plan: casting and content validation, Instagram connection for activation tracking, automated reporting, payment module, API. The responsible-influence page claims disclosure tracking, a compliance and credibility score on every creator profile and disclosure checks aligned with the Digital Services Act. | Method behind the score; Romania; prices. Vendor assertions. | covers_a_part (generic EU disclosure signal) |
| MOCAPP (Romanian, home page) | Agency and platform; campaign management in one place, budgeting and briefing, reports with tracked links and automatic discount codes; claims on campaigns and vetted influencers. | Content approval, payments, disclosure checks, CNA, ANPC or RAC compliance, festivals. | adjacent (the local player best placed to add it) |
| Modash (blog of 2026-11-03, pricing page) | Collects creator content automatically; flags posts missing required ad disclosures; alerts for missing tags; AI connector on all plans. Essentials 199 USD a month billed yearly with 100 creators tracked; Performance 499 USD with 250. | Stories, YouTube and untagged keywords not supported for brand mentions per its FAQ; nothing on Romanian wording or on-screen mentions. | covers_a_part (generic label check) |
| impact.com Social Monitoring (one-sheet PDF, read as images) | Daily monitoring of creator posts for brand mentions, unapproved terms, brand safety and disclosure verification, described as checking for "sponsored" or "ad" disclosures; works on verified in-network partners; add-on for its creator customers. | Document date; non-English rules; on-screen mentions. | covers_a_part (generic label check) |
| HypeAuditor, likely sponsored posts (help article dated 2026-07-20) | A model predicts that a post is paid when the partnership is not clearly disclosed, using mentions, account type, post type, engagement and position; states 95% accuracy "currently"; shown in its competitor analysis report. | Platforms; legal labels; Romanian rules. | covers_a_part (finds probable ads without the contract) |
| UK ASA Active Ad Monitoring (regulator report page, 2025-05-09) | AI-based monitoring of over 50,000 pieces of content from 509 accounts on Instagram and TikTok; about 57% of influencer ads complied; 34% had no disclosure. Says influencers, brands, agencies and platforms share responsibility. | Not a product. | adjacent (shows that label checks on public posts are established practice) |
| YouTube Data API (Google reference) | Documents a field that is true when a video uses paid product placement, and the description text. | Access conditions on the page opened. | adjacent (data source) |
| Circle Club | SN only: talent-management platform said to hold campaigns, deliverables, timelines, usage rights and exclusivity. | Not opened. | lead, unverified |

Not opened for lack of budget: Zoomph, Optimy, Trak, Aspire, Upfluence, Captiv8, Later Influence, Sprout Social Influencer Marketing, GRIN and Blinkfire (the last two were opened by the agent behind file 22).

Null results worth recording:
- Romanian search for a tool that checks CNA notification status or ad marking returned only press and law-firm commentary. MOCAPP's home page mentions no compliance feature.
- Search for Romanian festival sponsor recap practice returned no organiser interview and no published sponsor report. A consumer study of event sponsorship effects exists (iVent Vibe 2026, SN).
- No vendor page I opened mentions the Romanian fixed mentions, the description statement, the 5-second rule or CNA scope.

## 3. The uncomfortable question

Could the team get most of the value from what it already has?

Yes, for most of the ledger:
- One record per deal with a property or entity field, deliverables with owner, due date and status, proof links and photos, filtered views for the sponsor: a shared base in Airtable, Notion or a spreadsheet. Airtable publishes this template with the recap automation and an AI-drafted narrative.
- Contract to deliverables for a handful of deals: paste the document into a general AI assistant and ask for a table. The vendor AI features do the same and still ask a human to check.
- Recap: once deliverables and proof are structured, the assistant or the template drafts it.
- CNA scope: a five-plus-five checklist per channel, for a filing made once.
- Label on a handful of posts: the platform's own paid-partnership switch plus a checklist. A fixed opening card and a caption snippet in the editing template would meet the code's form without any checker.

No, or not well:
- Checking every sponsored video, across many channels, for the fixed on-screen mention in the first seconds and the description statement.
- Joining the deal list to what was actually published, to catch posts owed but missing, or published without the mention.
- Capturing stories as proof before they vanish.
- Sharing deal data across separate legal entities. That is a governance question no tool settles.

## 4. Are the concept's premises supported?

- "One brand-partnership team spans agency, division, festival and resort" (S9). Supported by two names appearing in two places. File 12 notes that identity was not confirmed for one of them. Operational unity is an inference.
- "The same sponsors appear on several properties". Supported for the festival and the resort only, which share a site and a chief executive. Cross-reading two lists recorded by other agents (festival homepage partner strip in file 04, resort partner list in file 12; neither re-opened by me) gives about six brand names on both; this is a name match, not proof of one contract. File 12 states that no brand was found both at a festival and in a film or in creator content. So there is no evidence of one deal spanning label artists, creators and film.
- "Group properties". Per digest S1 and S5 to S8 the names sit in at least four legal entities with different owners: the festival is organised by one company and invoiced by another, and its founder says he bought out the label's stake; the resort is a third company with the label as majority investor; the creator network is reported as wholly owned by its founder; the label holds shares of unknown size in the film company; Believe holds 25% of the label company. A single ledger means cross-entity sharing of commercial contracts.
- "No results are published" (C2, C3). Absence of published case results does not show absence of internal recaps. C3 itself lists Reporting as one of the six steps the agency sells, which suggests a reporting routine exists.
- "Sponsors value a fulfilment report" (I2). A 2016 survey, largely North American. No Romanian source found, by file 22 or by me.
- "Deliverables live in spreadsheets, proof is assembled by hand" (file 22, A3 and A4). Vendor claims only.
- "New Romanian rules" (I3, I4). See 1.5: real, current and specific, but aimed at channel holders, not at the brand team.

## 5. The two risks I was asked to assess

(a) The prototype needs contracts the team does not have. Confirmed. Contracts, deliverable status, proof and past recaps are all private, and no brief, sponsor deck or delivery spec was found in public (file 12). Public stand-ins exist: the resort's index of three notarised campaign rules, the festival's Black Friday rules, the partner lists and one sponsor's press release (files 04, 06, 12). But those documents hold promises to consumers (prizes, dates, mechanics), not the sponsor's entitlements. A demo built on them shows extraction from official documents, not a brand ledger. Everything that makes a ledger convincing (what was owed, by whom, what slipped) would be invented.

(b) Checking the hosts' own talents in front of the jury. Real and serious. The only part of the concept that runs on real public data is the label check. Base rates are poor everywhere it has been measured: ANPC found inconsistent marking in a sample where all 10 published commercial content; the ICPEN sweep found about one in five consistent; the UK regulator found about 57% compliance. A live run over the organiser's roster would very probably surface unmarked posts by named people, on stage, days after a notification deadline. It could also be wrong (the tool cannot know which posts are paid), which adds a defamation and data-protection angle that I flag but did not research. Mitigation: never run it on third parties; run it on drafts the user uploads, on the team's own test channel, or on invented examples.

## 6. A 24-hour prototype without privileged access

- Real inputs: public campaign rules and regulations of the properties (already catalogued in files 04 and 06), public partner lists, the official CNA and code texts as the rule base.
- Openly simulated: one fictional sponsor contract (marked as fictional), owners, due dates, proof uploads, sponsor sign-off, deals spread over several entities.
- Compliance check shown on: a draft video recorded by the team, with and without the opening mention and the description statement; CNA scope screening shown as a calculator on numbers the user types in.
- Cannot be shown credibly in 24 hours: real fulfilment gaps; time saved; accuracy of extraction on real Romanian contracts; Instagram and TikTok coverage at scale and for stories; the legal correctness of an in-scope verdict; that people in four companies would keep the ledger up to date.

## 7. Strongest reason it fails

Data access, during the hackathon and afterwards. The inputs are private and spread over several legal entities, so the team can only show a synthetic copy of a loop that already ships (Ticket Fairy, SponsorCX, the Airtable template). The one part that works on public data is the part that would embarrass the hosts if shown on real accounts. And the regulatory hook does not land on the intended users: the notification is a one-off duty of the channel holder that falls due before the event, and CNA says agencies have no obligations of their own.

Secondary reasons: pain evidence for the ledger is vendor-only; a tracker with an AI recap is the default idea for this challenge, so crowding is likely (not verifiable: the Discord rules channel is closed); comparable hackathons rewarded audience-facing products (digest H5).

## 8. What survives, and why the verdict is build_as_module

- A Romanian pre-publication check for sponsored video: the three fixed mentions with their position and duration, the description statement, the platform label, and a scope calculator for arts. 33 and 36. It rests on official texts read today, it is specific enough to test, and no vendor page opened covers it.
- A deal and deliverable record as the link between what was sold and what is about to be published. Kept thin, because the full ledger is a commodity.
- The module belongs inside a tool that creators, their managers or a content team already use before publishing, in whichever larger concept the team picks. Its user is the channel holder or the person approving the post, not the sponsor.
- Honest weakness of the module: the cheapest fix is a title-card template and a caption snippet. The checker earns its place only where one team oversees many channels and many deals.

Evidence that would move the verdict up to build: the organiser confirms deliverables are tracked in sheets and e-mail and that items get missed or made good; shows that one sponsor contract spans festival, resort and talent posts; offers one or two redacted contracts or past recaps for the 24 hours.

Evidence that would move it down to do_not_build: the team already runs a sponsorship CRM or a creator platform; counsel says the group's channels fall outside arts. 33 and 36, or that the platform label alone satisfies art. 114; the judging criteria reward audience-facing products; other teams announce the same tracker.

## 9. Pilot metrics

- Share of contracted deliverables with proof attached by the due date, per sponsor; baseline from one past deal rebuilt by hand.
- Hours from event end to recap sent; share of recaps the sponsor accepts without rework.
- Precision and recall of AI-extracted deliverables against a human list on 5 to 10 past contracts.
- Share of sponsored videos passing the pre-publication check at first submission (opening mention, description statement, platform label).
- Count of owed posts caught as missing or unmarked before the campaign ends.
- Share of roster channels screened against arts. 33 and 36; of those in scope, share with notification filed and contact e-mail shown.
- Adoption: share of live deals entered within 30 days; weekly active deliverable owners; number of legal entities that agree to share deal data.

## 10. Sources

| # | URL | Type | Date | Opened |
|---|---|---|---|---|
| 1 | https://media.cna.ro/Decizia_CNA_nr_116_24_02_2026_Licentiere_autorizare_notificare_SMA_publicata_M_Of_f95e47dee7.pdf | official text, regulator copy of the gazette version | adopted 2026-02-24, M.Of. 2026-08-28 | yes (MV-image pp. 1-3 and 17-26, text cross-check) |
| 2 | https://media.cna.ro/CNA_Decizia_116_2026_Intrebari_si_raspunsuri_8abe8fdd13.pdf | official regulator guidance | 2026-11-16, posted 2026-11-24 | yes (MV-image, all 42 pages) |
| 3 | https://cna.ro/a-decizia-cna-nr-1162026-intrebari-si-raspunsuri-despre-notificarea-canalelor-de-pe-platformele-de-partajare-a-materialelor-video-dzew4t1gv284tz239l9wt80r/ | official page | 2026-11-24 | yes (AO) |
| 4 | https://www.cna.ro/a-decizie-nr-116-din-24-februarie-2026-privind-procedura-de-licentiere-de-autorizare-si-de-notificare-a-serviciilor-media-audiovizuale-f7lm0wjz0eli08jh4l0add17/ | official page listing the decision and five annexes | retrieved 2026-11-25 | yes (AO; attachments have no visible links) |
| 5 | https://cna.ro/a-comunicat-de-presa-decizia-cna-nr-1162026-a-fost-publicata-in-monitorul-oficial-ce-se-schimba-si-ce-nu-se-schimba-in-mediul-online-uymghr17p67ul6wl9iuxjc6h/ | official press release | 2026-09-02 | yes (AO) |
| 6 | https://media.cna.ro/Decizia_CNA_nr_573_2025_Codul_audiovizualului_cu_modificarile_ulterioare_la_data_de_11_12_2025_ab2f6787a8.pdf | official consolidated text of the code | as of 2025-12-11 | yes (MV-text: arts. 1, 113, 114, 119, 123, 131) |
| 7 | https://www.anm.ro/_/LEGI%20ORDONANTE/Decizia%20CNA%20573-2025.pdf | copy of the code on another state agency's site | file of 2025-07-23 | yes (MV-text; same wording for arts. 114, 119, 123) |
| 8 | https://media.cna.ro/Legea_audiovizualului_nr_504_2002_cu_modificarile_si_completarile_ulterioare_de_la_data_de_19_10_2026_8b8233bd99.pdf | official consolidated text of the law | as of 2026-10-19 | yes (MV-text: arts. 42^7 to 42^9 in part, 90, 91, 91^2) |
| 9 | https://legislatie.just.ro/Public/DetaliiDocument/37503 | official legislation portal, same law | consolidated, amendment note of 2026-10-19 | yes (AO; same amounts) |
| 10 | https://www.anpc.ro/public/articol/anpc-nereguli-in-marcarea-continutului-comercial-la-unii-influenceri | official press release | 2026-07-02 | yes (AO, two passes) |
| 11 | https://www.anpc.ro/public/category/comunicate-de-presa?page=2 | official press list | retrieved 2026-11-25 | yes (AO) |
| 12 | https://www.icpen.org/news/1488 | official network news item | 2026-06-30 | yes (AO) |
| 13 | https://www.icpen.org/sites/default/files/2026-06/ICPEN%202026%20SWEEP%20EXTERNAL%20REPORT.pdf | official report | 2026-06 | no (link only) |
| 14 | https://cna.ro/a-situatii-privind-licentele-audiovizuale-avizele-de-furnizare-a-serviciilor-media-audiovizuale-la-cerere-avizele-de-retransmisie-si-autorizatiile-de-re-fl7wut28fqxu5c0y94sohaf7/ | official registers page | 2026-03-18 | yes (AO; no platform-channel list) |
| 15 | https://www.revistabiz.ro/noi-reguli-pentru-creatorii-de-continut-ce-trebuie-sa-stii-daca-monetizezi-un-canal-de-social-media/ | law-firm commentary in trade press | 2026-09-07 | yes (AO; secondary) |
| 16 | https://www.ticketfairy.com/event-operating-system/exhibitors-and-sponsors/sponsor-deliverables-and-proof | vendor page | retrieved 2026-11-25 | yes (AO) |
| 17 | https://www.sponsorcx.com/ and https://www.sponsorcx.com/property-product/ | vendor pages | retrieved 2026-11-25 | yes (AO) |
| 18 | https://www.airtable.com/use-cases/partnership-sales-campaign-tracking-sports-entertainment | vendor page | retrieved 2026-11-25 | yes (AO) |
| 19 | https://kore.twocircles.com/ | vendor page | retrieved 2026-11-25 | yes (AO) |
| 20 | https://www.creatoriq.com/ ; https://www.creatoriq.com/brand-safety ; https://www.creatoriq.com/influencer-marketing-solution/governance | vendor pages | retrieved 2026-11-25 | yes (AO) |
| 21 | https://www.traackr.com/ ; https://www.traackr.com/influencer-tracking | vendor pages | retrieved 2026-11-25 | yes (AO) |
| 22 | https://www.kolsquare.com/en/pricing ; https://www.kolsquare.com/en/influence-responsable/responsible-influence | vendor pages | retrieved 2026-11-25 | yes (AO) |
| 23 | https://mocapp.net/ | vendor page | retrieved 2026-11-25 | yes (AO) |
| 24 | https://modash.io/blog/influencer-ad-disclosure ; https://www.modash.io/pricing | vendor blog and pricing | 2026-11-03 ; retrieved 2026-11-25 | yes (AO) |
| 25 | https://discover.impact.com/downloads/one-sheets/social-monitoring-one-sheet-1024.pdf | vendor one-sheet | undated | yes (MV-image, 2 pages) |
| 26 | https://help.hypeauditor.com/en/articles/4191290-what-do-likely-sponsored-posts-represent | vendor help article | 2026-07-20 | yes (AO) |
| 27 | https://www.asa.org.uk/news/influencer-ad-disclosure-on-social-media-instagram-and-tiktok-report-2024.html | regulator report page (UK) | 2025-05-09 | yes (AO) |
| 28 | https://developers.google.com/youtube/v3/docs/videos | platform API reference | retrieved 2026-11-25 | yes (AO) |
| 29 | https://developers.facebook.com/blog/post/2026/04/22/instagram-api-updates-for-partnerships-metrics-collaboration-and-engagement/ | platform developer blog | 2026-04-22 | yes (AO) |
| 30 | https://listicler.com/best/best-tools-influencer-managers-20-plus-talent | list article | updated 2026-08-20 | yes (AO; generic tools only) |
| 31 | https://cna.ro/c-01-legislatie-audiovizual-lp48rj3x2zqx29fh16033zky/ ; https://cna.ro/c-legea-si-codul-pi8g5iroa9meux9yk3igw52b/ ; code and law pages | official index pages | retrieved 2026-11-25 | yes (AO) |
| 32 | https://www.wall-street.ro/articol/media-and-advertising/influencerii-intra-sub-lupa-cna-cine-trebuie-sa-si-declare-canalul.html | press | unknown | no (SN: says CNA already ordered measures in 2026 over commercial communications on four platforms; the commentary in row 15 says the same) |
| 33 | https://cnmc.es/prensa/sanciones-influencers-20260723 | regulator release (Spain) | 2026-07-23 | no (SN) |
| 34 | https://www.g2.com/sellers/circle-club | directory page | unknown | no (SN) |
| 35 | https://technical-regulation-information-system.ec.europa.eu/ro/notification/27749/print | EU notification database | n/a | no (error page) |
| 36 | https://library.tiktok.com/ | platform library | n/a | no (empty response) |
| 37 | https://www.thedrum.com/industry-insight/influencer-strengthens-tech-offering-with-launch-asa-complaint-ad-checker | trade press | unknown | no (empty response) |
| 38 | https://www.mondaq.com/broadcasting-film-tv-radio/1706588/romania-tightens-advertising-rules-under-the-new-audiovisual-code | legal commentary | unknown | no (redirect not followed) |

## 11. Queries run (13 of 15)

1. Decizia CNA nr. 116/2026 Monitorul Oficial creatori de conținut notificare text integral
2. ANPC comunicat de presă ICPEN sweep influenceri 2026 publicitate marcată conținut generat AI
3. Decizie nr. 116 din 24 februarie 2026 privind procedura de licențiere, de autorizare și de notificare a serviciilor media audiovizuale (official and legal-database domains only)
4. ANPC influenceri ICPEN verificare marcarea conținutului comercial comunicat (anpc.ro and icpen.org only)
5. influencer ad disclosure monitoring tool automatically detect undisclosed sponsored posts #ad compliance software brands agencies
6. instrument verificare influenceri notificare CNA Decizia 116/2026 platformă verifică marcarea publicității #publicitate conformitate agenții branduri
7. Decizia CNA 573/2025 Codul audiovizualului "Acest program conține publicitate" platforme de partajare a materialelor video articol
8. talent management agency software brand deal deliverables tracking contract AI extract deliverables approvals reporting for talent managers
9. CNA sancțiune 2026 creator de conținut publicitate nemarcată "comunicări comerciale" Instagram TikTok YouTube somație amendă influencer
10. sponsori festival România raport post-eveniment rezultate activare brand măsurare "sponsor" festival interviu parteneriate 2026
11. Codul audiovizualului Decizia 573/2025 art. 114 "conține publicitate" "afișată la începutul" (official and legal-database domains only)
12. "Lista furnizorilor de servicii media audiovizuale la cerere" "platformelor de partajare a materialelor video" CNA (cna.ro only)
13. Instagram Graph API paid partnership label branded content field public posts third party read

## 12. Dead ends

- cna.ro lists the decision, the code and the law as attachments without visible links; the PDF addresses came from search results. Two older code PDF addresses returned 404.
- The fetch tool cannot read PDFs; official PDFs were read as page images or as text extracted locally from the copy the tool saved.
- anpc.ro has no search; the release was found on page 2 of the press list.
- EU notification database print page: error page. TikTok library and The Drum article: empty responses. Mondaq: redirect to another host, not followed.
- No public list of notified platform channels found on cna.ro (page fetch and one domain-limited search).
- No Romanian compliance tool found; no Romanian festival sponsor recap source found.
- Not checked: whether Instagram or TikTok expose the paid-partnership label of third-party posts to an API; the full ICPEN report; any individual channel.
