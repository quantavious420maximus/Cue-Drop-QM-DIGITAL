# 44. Red team of concept F "clip missions": substitutes and demand

Date: 2026-11-25. Lens: does it exist already, would the organisers get it cheaper elsewhere, do they have the problem. Marking: [RAW] = value read in raw page text or raw page data today; [SUM] = search or fetch summary; [NOTE nn] = taken from a local note. Web searches used: 6 of 12.

**Verdict: build as a feature of something else.** The stand-alone product (AI cuts, fans repost, points per view) is already sold, is cheaper to rent than to build, collides with platform rules, and addresses a gap the organisers do not show. One piece survives: attribution of ticket sales to named fans, paid in the organiser's own inventory.

## 1. Real test (about 25 minutes, public pages only, no login)

Method: raw fetch of public YouTube channel and search pages, owner of each Short read through YouTube's public oEmbed endpoint, public TikTok profile pages. All counts [RAW], read 2026-11-25.

**The organisers already cut their own clips, at volume.**
- Public TikTok profile data: @beachplease 1.8M followers, 3,837 videos, 125.9M likes; @selly 2.5M, 2,165 videos; @globalrecords 643.8K, 5,095 videos; @nibiru 555.9K, 6,242 videos; @erikaisac 779.2K, 678 videos. https://www.tiktok.com/@beachplease , https://www.tiktok.com/@nibiru , https://www.tiktok.com/@globalrecords
- The festival's YouTube channel publishes each headliner set whole and again song by song: Future full set 483,938 views, plus at least 14 single-song cuts (864 to 200K views each). https://www.youtube.com/@BEACHPLEASEfestival/videos
- Selly's channel cuts its own Shorts from each episode: 6 of the 9 Shorts found for the latest polygraph episode are on @Selly.

**Unpaid fan redistribution exists but is small next to official posts (YouTube only).**

| Content (official views) | Fan or third-party items found | Their views |
|---|---|---|
| Future at Beach, Please! 2026 (full set 483,938; Carti full set 741,566) | 3 of 17 Shorts checked are non-official; 1 fan re-upload of the full set | 1.5K, 39K, 63K; re-upload 932. Official Shorts in the same results: 4.7K to 212K |
| Selly, "Prunea vs. Caparco" polygraph (509,758 in 2 days) | 3 of 9 Shorts non-official | 629, 1.3K, 1.8K. Selly's own six Shorts: 1.2K to 20K |
| Erika Isac "4 străzi" (1,583,888 in 2 weeks) | one fan channel (hearty.erikaa) with 8 Shorts in results, a 30-minute loop, a cover, a remix | fan Shorts 2.4K to 116K; loop 15K; cover 305. Label and artist Shorts for the song: 2.8K, 3.5K, 5.4K |
| Irina Rimes "Picătura chinezească" (660,356 in 12 days) | lyrics video, 1-hour loop, five "fan remix" uploads, a cover | 5,245; 322; 113 to 1.1K; 4.8K |
| Carla's Dreams "Seara asta" (895,455 in 13 days) | one re-upload, one 1:17 clip, three remixes | 738; 442; 39 to 276 |
| "Fugiți de Acasă" S3 trailer (100,669 in 8 days) | none found | n/a |

Search URLs: https://www.youtube.com/results?search_query=Future+Beach+Please+2026 (same pattern for the others).

What it showed: (a) fans do post without reward; (b) on YouTube the fan layer is one to three orders of magnitude below the official video; (c) the only case where fans beat the official short clips is a dedicated fan channel making its own edits (Erika Isac), which is original content, not a reposted official cut; (d) official accounts did not visibly interact in the data I could read (comments and likes by owner were not checked). Also seen: a Global Records Short titled "Fanii Carla's Dreams sunt recompensați" (97K views), so the label already rewards fans in some form; content not inspected. https://www.youtube.com/shorts/sKVnWvbrD2k

Limits: TikTok and Instagram are where this audience is, and their hashtag and sound pages returned no counts without login (TikTok tag pages return an empty data shell to a raw fetch). So the size of unpaid fan posting on TikTok is **unknown**. It can be measured by the organisers in one hour inside their own accounts: TikTok sound pages (posts per sound), YouTube Studio "Other channels" filter, Content ID reports.

## 2. The five premises

1. **"Real accounts, so nobody can ban you": does not hold.** TikTok makes "unoriginal or reused material without anything new" ineligible for the For You feed and bans trading services that boost engagement; Instagram recommends only the original of identical content; YouTube terms forbid "paying people or providing them with incentives to increase a video's views" [NOTE 41, RAW official policies]. https://www.tiktok.com/community-guidelines/en/integrity-authenticity , https://www.youtube.com/static?template=terms&gl=RO&hl=en . Hundreds of accounts posting the same 30 cuts is the named pattern. Real accounts remove the bot problem, not the duplicate and incentive problems.
2. **"Fans are motivated because they win": partly.** Plausible, sold by SocialLadder with non-cash rewards [NOTE 40, vendor claims]. No independent data on view lift. Under points-per-view the fan's incentive is views anywhere, not buyers in Romania; a vendor analysis warns views from audiences that cannot buy "will never convert to a ticket" [SUM, vendor blog] https://findclout.com/blog/best-festival-clipping . MIDiA: "virality doesn't always sell tickets. Fandom does" [NOTE 40, analyst].
3. **"Exactly who and from which city": partly.** Who posted: yes. Viewer city per clip: not available on TikTok or Instagram; YouTube only for the channel owner [NOTE 41, RAW developer docs]. The fan's own city is a signup field, nothing more.
4. **"The model exists and works": exists, yes; "works" unproven, and local demand looks thin.** Median rate about $1 per 1,000 views on Content Rewards [NOTE 40]. The Romanian platform Clout Pact, live since 30 Sep 2026, shows "1 campanii active · 328,24 RON buget disponibil" today, a pilot at 3.00 RON per 1,000 views [RAW, vendor page] https://cloutpact.com/campanii . None of the organisers appears on it.
5. **"AI cutting is the hard part": false.** Klap API prices a 30-clip job at about $24 [NOTE 40, vendor docs] https://docs.klap.app/pricing . And the organisers already cut by hand at a rate of thousands of posts per account (test above).

## 3. Substitutes: could existing tools do this today? Yes.

| Need | Existing tool | Evidence |
|---|---|---|
| Cut clips | In-house editors (already doing it); Klap, Vizard, OpusClip APIs | test above; NOTE 40 |
| Pay strangers per view, with bot scoring | Content Rewards (10% fee, $1,000 minimum); Clout Pact in lei | NOTE 40; https://cloutpact.com/campanii |
| Fan missions paid in tickets, meet and greet, merch | SocialLadder; Audience Republic from $98 a month | NOTE 40, vendor pages |
| See fan uploads of a song and their views | YouTube Insights for Artists: Total Reach includes "Videos uploaded by fans with your music"; "Other channels" filter [RAW, official help] https://support.google.com/youtube/answer/9419340?hl=en | free, owner login |
| See posts per song on TikTok | TikTok for Artists: "Song performance: the number of views, posts and creator engagements per track" [RAW, official newsroom, 3 Jun 2025]. Romania is not in the country list on that page (updated 26 Aug 2025); current availability for Romania not confirmed. https://newsroom.tiktok.com/tiktok-for-artists-launches?lang=en | free |
| Amplify the best fan post | TikTok Spark Ads: "Publish ads using organic posts made by other creators (with their authorization)" [RAW, official help, updated June 2026] https://ads.tiktok.com/help/article/spark-ads-faq | ad budget |
| Reward codes and upgrades | Festival's own redemption codes, upgrades, 10,000 bank upgrade codes | NOTE 42, rules art. 3.13 |

Plain answer: a marketing lead could run this next week with a shared folder of their existing cuts, a Clout Pact or Content Rewards campaign (or a form plus SocialLadder for non-cash rewards), Spark Ads on the best fan posts, and hand-issued Fast Lane codes. No new product needed for the views part.

## 4. Do the organisers have the problem, and why have they not done this?

- No public statement from any organiser names a distribution gap (NOTE 42). They have 1.8M and 2.5M TikTok followers, a paid ads team at the label, a 500-creator ambassador programme, a discount-for-tagged-story promotion, and a sponsor TikTok show (NOTE 42, b3, b5, b6).
- What they do not show anywhere is **attribution**: Selly credits a film with 1 million euro of ticket sales with no method; the ambassador programme has no published tracking; sponsor articles report no numbers (NOTE 42, a1, b3, e). The festival's TikTok Manager role is tied to "a vinde bilete" and is vacant (NOTE 42, a3).
- Likely reasons a view-reward scheme was not built: the rights chain for concert footage is not theirs to hand to fans (rules art. 9.3, 13.3); a fifth of the audience is 16 to 17; incentivised posts need the branded-content toggle (NOTE 42, 43). These are reasons, not oversights.

## 5. Money path

- Marketplace model: organiser funds a budget, platform keeps about 10%, clippers get the rest. At roughly $1 per 1,000 views the fee pool is small; sizing needs the organisers' real seeding budget (unknown).
- Inventory model (the concept): no cash to fans; the organiser gives Fast Lane (list price 10 EUR), upgrades, merch. Somebody still has to pay the team: a licence fee from the organiser, or a sponsor paying for branded missions (precedent: eMAG's 38-episode TikTok show, NOTE 42 b6).
- To size it one must know: tickets sold per fan code and how many were incremental; marginal cost and capacity of Fast Lane and upgrades; the organisers' current paid cost per 1,000 views and per ticket on TikTok ads; how many fans aged 18+ would enrol; what a sponsor pays today for an activation with no reporting. None is public.

## 6. Three-minute demo

Real: one licensed long video cut by a clipping API; a fan page with a mission, a personal code and link; public YouTube view counts read live with a Data API key; TikTok view counts for up to 10 sandbox accounts (NOTE 41); a redemption ledger; this note's table as the "before" picture.
Simulated: hundreds of fans; TikTok and Instagram counts at scale (app review takes days to two weeks and rejects apps in development); viewer city; ticket sales attribution (needs the ticketing partner); reward redemption at the gate.

## 7. Strongest surviving version (under 120 words)

Not a clipping marketplace. A **fan attribution layer for the existing ambassador and ticketing flow**: each adult fan or ambassador gets a personal code and link (the rules already define redemption codes); the organisers' existing cuts are offered as raw material, but points come from verified ticket purchases, registrations or pre-saves, not from views; fans must add their own edit and switch on the paid-partnership label; rewards are Fast Lane, upgrades and merch already in stock; the organiser gets a table of which fan, city and clip sold tickets, and can Spark-boost the winners. Sold as a feature inside the festival app or the ambassador programme, with a sponsor-funded mission as the revenue line.

## Not covered

TikTok and Instagram fan-post volumes; whether the organisers already use clippers privately; the ambassador programme's terms; the NIBIRU app's features (one search found only the eMAG login); TikTok ad prices in Romania; SocialLadder pricing.
