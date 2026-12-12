# Social APIs for the clipping campaign (YouTube, TikTok, Instagram)

Researched 26 Nov 2026 from official docs only. Method: WebFetch returns a model-written summary of each page, not raw page text. So "confirmed" below means "the fetch of that URL stated it today". Wording of quotes is as summarised by the fetcher; re-check before quoting publicly. Anything not stated is marked "not confirmed". Nothing filled from memory. No account created, no API called.

Fetch problem: after the first 5 TikTok pages, developers.tiktok.com returned HTTP 403 on every later fetch (app creation, sandbox, review, rate limits, token refresh, Login Kit web). TikTok sections 4 to 6 are therefore mostly "not confirmed".

---

## 1. YouTube Data API v3

### 1.1 Login flow and scopes
- OAuth 2.0 server-side web flow; `access_type=offline` is needed to get a refresh token. Confirmed: https://developers.google.com/youtube/v3/guides/auth/server-side-web-apps
- Refresh token is returned only on first authorization; `prompt=consent` forces a new one. Confirmed: same URL.
- Scope list from the YouTube auth guide includes `youtube.readonly` ("View your YouTube account"), `youtube`, `youtube.force-ssl`, `youtube.upload`. Confirmed: https://developers.google.com/youtube/v3/guides/authentication
- The same page says to request the narrowest scope. `youtube.readonly` is the narrowest listed that reads the user's own channel and videos. Whether it is flagged sensitive/restricted for verification: not confirmed (scopes page https://developers.google.com/identity/protocols/oauth2/scopes was truncated before the YouTube section).

### 1.2 Endpoints and fields
- `channels.list` with `mine=true` (needs authorized request) and `part=contentDetails` gives the uploads playlist (`contentDetails.relatedPlaylists.uploads`). The page says `contentDetails` holds "uploads" properties; exact path not spelled out on page. Confirmed (partially): https://developers.google.com/youtube/v3/docs/channels/list
- `playlistItems.list` with `playlistId`, `part`, `maxResults` up to 50. Confirmed: https://developers.google.com/youtube/v3/docs/playlistItems/list. Whether `contentDetails.videoPublishedAt` exists: not confirmed on that page.
- `videos.list` with `id=` (comma list) and `part=snippet,statistics`. Confirmed: https://developers.google.com/youtube/v3/docs/videos/list
- Fields (confirmed): https://developers.google.com/youtube/v3/docs/videos
  - views: `statistics.viewCount` (unsigned long). Counts a view when playback begins; applies to long-form, Live and Shorts.
  - caption/description: `snippet.description` (max 5000 bytes). Title: `snippet.title`.
  - publish time: `snippet.publishedAt` (ISO 8601, when made public; for private/unlisted it is upload time).
  - permalink: not a field on the page as fetched. Build it from the video id (`https://www.youtube.com/watch?v=<id>`): that URL pattern is NOT confirmed from docs.
- `viewCount` needs no special account type or insights permission (public statistic). Confirmed by the field being in `videos` resource and public-data guidance: https://developers.google.com/youtube/v3/guides/authentication

### 1.3 Several accounts per person
- Technically one OAuth grant per Google account/channel. Terms: the policy fetch said it "doesn't address multiple user accounts directly". Not forbidden in anything read, but not affirmatively confirmed either. https://developers.google.com/youtube/terms/developer-policies
- Refresh-token cap: 100 per Google account per OAuth client ID; new ones silently invalidate the oldest. Confirmed: https://developers.google.com/identity/protocols/oauth2

### 1.4 Before app review
- Refresh tokens for an external app in "Testing" publishing status expire after 7 days (unless only name/email/profile scopes). Confirmed: https://developers.google.com/identity/protocols/oauth2 (section on token expiration). This matters: re-consent weekly in testing, fine for a 7 Dec demo if accounts connect the week of the demo.
- Testing-mode test-user list and the 100-user cap: not confirmed (not on pages fetched).
- Access token lifetime: page gives `expires_in` only, no number. Refresh: use refresh token; on `invalid_grant` re-authenticate. Confirmed: server-side-web-apps URL above.
- Refresh tokens also die after 6 months unused or on revoke. Confirmed: oauth2 URL above.
- Note: "Videos from unverified API projects are not restricted to private mode" (about uploads, irrelevant to reading). Confirmed: videos resource page.

### 1.5 App review for production
- OAuth verification is required for public apps using scopes that access certain user data; "unverified app" screen persists until verification request. Confirmed (loosely): server-side-web-apps URL. Verification requirements and timeline: not confirmed.
- Extra API quota needs a compliance audit via YouTube API Services Audit and Quota Extension Form; docs say only that the team will contact "as soon as possible". No timeline stated. Confirmed: https://developers.google.com/youtube/v3/guides/quota_and_compliance_audits

### 1.6 Quota and rate
- Default 10,000 units/day per project (all other endpoints) plus separate 100 `search.list` calls/day. Reset at midnight Pacific. `videos.list`, `channels.list`, `playlistItems.list` cost 1 unit each. Confirmed: https://developers.google.com/youtube/v3/determine_quota_cost and https://developers.google.com/youtube/v3/getting-started
- 10 accounts hourly: per account about 1 `playlistItems.list` + 1 `videos.list` (up to 50 ids) = about 2 units; 10 accounts x 24 h x 2 = about 480 units/day. Arithmetic from confirmed costs; assumes each account has at most 50 videos in play. Larger scale: audit/extension needed beyond 10,000 units/day.

### 1.7 Policy on contests/rewards (check with counsel)
- The developer policy fetch said it "doesn't address" contests or rankings. Confirmed absent in summary.
- But III.F.3.c (as summarised): "must not offer or provide incentives, rewards, or other compensation to users" for views/likes/subscriptions. Link: https://developers.google.com/youtube/terms/developer-policies . This is the clause to read in full: a campaign that pays participants per view may collide with it. Exact scope of the clause (applies to API client's own users vs. third-party content): not confirmed.
- III.E.3.b (as summarised): authorized data must not be displayed to anyone other than the authorizing user. A public Top 10 with view totals may be affected. Not confirmed how it applies; read the full text.
- Data storage: non-authorized stats not stored over 30 days; authorized data must be refreshed/verified every 30 days (summary of III.E.4). Same URL.

### 1.8 API key only, no login (public video)
- Confirmed: use an API key for requests that "only retrieve public data" such as public video metadata. https://developers.google.com/youtube/v3/guides/authentication
- So `videos.list?part=snippet,statistics&id=<videoId>&key=KEY` for a public video should work: `viewCount`, `description`, `publishedAt`. The specific videos.list page does not itself state API key suffices ("not confirmed" on that page); the authentication guide does state the general rule.
- `channels.list` by `id` or `forHandle`: whether API key alone works is not stated on that page (not confirmed). Playlist uploads via API key: not confirmed.
- Design consequence: for YouTube, an organiser could skip OAuth entirely and have participants submit video URLs. Unlisted videos: not confirmed whether readable with a key.

---

## 2. TikTok (Login Kit + Display API)

Many pages blocked (403) after the first five. Treat everything not listed as confirmed as unknown.

### 2.1 Login flow and scopes
- Login Kit (Web/iOS/Android) with `scope=user.info.basic,video.list`; exchange code for access token + open_id. Confirmed: https://developers.tiktok.com/doc/display-api-get-started
- Requirements: developer account, approval for Login Kit and a TikTok API product, scopes granted to the app. Confirmed: same URL.
- Exact web authorize URL and params: not confirmed (page 403).

### 2.2 Endpoints and fields
- `POST https://open.tiktokapis.com/v2/video/list/`, scope `video.list`, newest first, public posts only; body `max_count` (default 10, max 20), `cursor`. Confirmed: https://developers.tiktok.com/doc/tiktok-api-v2-video-list
- `POST https://open.tiktokapis.com/v2/video/query/` with `filters.video_ids` (up to 20 per request) and required `fields` query param. Confirmed: https://developers.tiktok.com/doc/tiktok-api-v2-video-query
- Video object fields (confirmed): https://developers.tiktok.com/doc/tiktok-api-v2-video-object
  - views: `view_count` (int64), also `like_count`, `comment_count`, `share_count`
  - caption: `video_description` (max length 150) and `title` (max 150)
  - publish time: `create_time` (UTC epoch seconds)
  - permalink: `share_url`
  - id: `id`
- No business/creator account or insights permission mentioned for `view_count`; it is a plain Video Object field under `video.list`. Confirmed by those pages. Whether personal vs business accounts differ: not confirmed.
- Design note: `video_description` max length 150 on the object page; a hashtag-heavy caption may be truncated in what the API returns. Whether the API truncates or it is only the posting limit: not confirmed. Test with a real caption before demo.

### 2.3 Several accounts per person
- Not confirmed (terms not fetched). Technically each TikTok account gives its own open_id and token.

### 2.4 Before app review
- Access token lifetime: 2 hours (`expires_in`) per https://developers.tiktok.com/doc/oauth-user-access-token-management ; but the Display API get-started page says 86,400 seconds (24 h). The two fetched pages disagree: not confirmed which is current; always read `expires_in`.
- Refresh token lifetime 180 days; each refresh returns a new refresh token that must replace the stored one. Confirmed: oauth-user-access-token-management URL above.
- Refresh endpoint/grant_type: not confirmed (page not fetched).
- Sandbox, target-user list, number of test accounts, whether unaudited apps can call video.list: not confirmed (403).

### 2.5 App review
- Display API requires "approval for Login Kit and a TikTok API product". Confirmed: display-api-get-started URL. Review requirements, demo video, timeline: not confirmed.

### 2.6 Rate limits
- Page states no rate limit for video/query. Confirmed: video-query URL. Official rate-limit page returned 403: not confirmed.
- Practical: 10 accounts hourly, one `video/list` page (20 videos) or one `video/query` (20 ids) per account: 10 calls/hour, negligible unless the undisclosed limit is tiny.

### 2.7 Policy on contests/rewards
- Not confirmed. TikTok developer terms were not fetched. Must be read before launch.

---

## 3. Instagram (API with Instagram Login / Graph API)

### 3.1 Login flow and scopes
- Instagram API with Instagram Login is for "Instagram professionals: businesses and creators". Personal accounts are not covered. A Facebook Page is not required. Confirmed: https://developers.facebook.com/docs/instagram-platform/instagram-api-with-instagram-login
- Permissions: `instagram_business_basic` (profile and media), `instagram_business_manage_insights` (insights). Instagram User token on `graph.instagram.com`. Confirmed: https://developers.facebook.com/docs/instagram-platform/reference/instagram-media/insights
- Alternative: Facebook Login variant uses `instagram_basic`, `instagram_manage_insights`, `pages_read_engagement` on `graph.facebook.com`. Confirmed: same URL.
- Authorize URL/params: not confirmed (not fetched).

### 3.2 Endpoints and fields
- IG Media fields: `caption`, `permalink`, `timestamp` (ISO 8601 UTC), `media_type`, `media_product_type` (AD/FEED/STORY/REELS), `like_count`, `comments_count`. Confirmed: https://developers.facebook.com/docs/instagram-platform/reference/instagram-media
  - Caveat: the fetch said `caption` and `media_product_type` are "Available with Instagram API with Facebook Login only". That would be a big problem for the Instagram Login variant. Not confirmed whether this is a summariser misread; verify on the raw page.
- `view_count` on the media node is "Business Discovery API only". So views are NOT a plain media field. Confirmed: same page.
- Views via insights edge: `GET /{ig-media-id}/insights?metric=views`; `views` supported for FEED, REELS, STORY, marked "In development". Counts organic only. Confirmed: https://developers.facebook.com/docs/instagram-platform/reference/instagram-media/insights
  - Needs `instagram_business_manage_insights` (Instagram Login). Confirmed same URL.
  - Not available for media within an album (carousel children); data can be delayed up to 48 h; unavailable data returns empty set, not 0. Confirmed: same URL.
  - `total_views` is Facebook Login only and includes ad activity. Confirmed: same URL.
- Media list endpoint (`/{ig-user-id}/media`): reference page returned 404 at the URL tried. Exact list endpoint and pagination: not confirmed.

### 3.3 Several accounts per person
- Not confirmed. Meta Platform Terms page fetched mentioned multiple accounts only in the context of evading enforcement (section 7.e.i.3, as summarised): https://developers.facebook.com/terms/dfc_platform_terms/ . Nothing found that forbids it, nothing that affirms it.

### 3.4 Before app review
- Standard Access is default; "meant for development and testing, or for apps used only by people with roles on the app". Confirmed: https://developers.facebook.com/docs/instagram-platform/overview
- Doc did not use words "development mode" or "testers" in that fetch. Whether role holders must be added by hand and caps on number: not confirmed in fetched text (roles are implied).
- Tokens: authorization code 1 h; short-lived token 1 h; long-lived 60 days, refreshable before expiry; refresh mechanics not described. Confirmed: overview URL above. Refresh endpoint: not confirmed.

### 3.5 App review
- Advanced Access is needed if serving professional accounts you don't own/manage or users without an app role; needs App Review and Business Verification. Confirmed: overview URL. Timelines: not confirmed.

### 3.6 Rate limits
- Rolling 24 h: "Calls within 24 hours = 4800 * Number of Impressions" (impressions of the app user's account content in the last 24 h). Confirmed: overview URL. Small accounts with little reach therefore get a small budget: not computed, depends on real impressions. 10 accounts hourly with 2 calls each is low volume, but risk exists for near-zero-impression accounts: not confirmed.

### 3.7 Policy on contests/rewards
- Meta Platform Terms fetch: "does not address contests, promotions, rewarding users for views, or rankings". https://developers.facebook.com/terms/dfc_platform_terms/ . Instagram-specific platform policy not fetched: not confirmed.

---

## 4. What the owner must create by hand (in order)

Time estimates only where docs state one. None of the pages fetched stated a time for any step, so every cell reads "not stated in docs".

| # | Item | Platform | Detail | Docs-stated time |
|---|---|---|---|---|
| 1 | Google Cloud project, enable YouTube Data API v3 | YouTube | project + API key (public reads) | not stated |
| 2 | OAuth consent screen (External, Testing) + OAuth client ID, add each team Google account as test user | YouTube | refresh tokens die after 7 days in Testing; test-user cap not confirmed | not stated |
| 3 | TikTok developer account + app, add Login Kit and Display API, request scopes `user.info.basic`, `video.list` | TikTok | sandbox/target-user steps not confirmed (403) | not stated |
| 4 | Meta developer account + Meta app, add Instagram product (Instagram Login) | Instagram | give each team Instagram account an app role (implied by Standard Access wording; exact steps not confirmed) | not stated |
| 5 | Convert each team Instagram account to Professional (Business/Creator) | Instagram | personal accounts not supported | not stated |
| 6 | Redirect URIs, HTTPS callback host for all three | all | exact rules for TikTok/Meta not confirmed | not stated |
| 7 | (Later, production) YouTube OAuth verification + quota audit; TikTok app review; Meta App Review + Business Verification | all | review contents confirmed only at headline level | not stated |

## 5. Recommended demo setup (could run within a few days)

1. YouTube first, fully working: API key for any public video, plus OAuth in Testing mode for the 5 to 10 team accounts. Re-consent just before 7 Dec (7-day refresh expiry). Hourly cost about 480 units/day, far under 10,000.
2. TikTok: create the app now, because review and sandbox behaviour are unconfirmed and are the schedule risk. Use `video/list` to discover and `video/query` for hourly refresh. Check with a real caption whether `video_description` returns full hashtags (150 char note). Fallback if TikTok blocks unaudited apps: participants paste video URL and the team screenshots/manual-enters, labelled honestly as manual.
3. Instagram: use team accounts converted to Professional, added as app role holders under Standard Access, `instagram_business_basic` + `instagram_business_manage_insights`, read `views` from the insights edge. First test that `caption` is returned under Instagram Login (flagged in 3.2). Expect up to 48 h data delay and "In development" label on `views`. Fallback: show IG views as "pending" or entered by hand.
4. Store per-account token + expiry; refresh job daily. Compute hashtag match and window check from `description` / `video_description` / `caption` and `publishedAt` / `create_time` / `timestamp`.
5. Do not describe the leaderboard as paying for views until the YouTube policy clause III.F.3.c and III.E.3.b are read in full.

## 6. What I could not confirm

- TikTok: web authorize URL and params; refresh endpoint; sandbox/target users and their cap; whether unaudited apps can call `video.list`; app review rules and timeline; rate-limit numbers; developer terms (multi-account, contests); conflict between 2 h and 24 h token lifetime.
- TikTok: whether API truncates `video_description` at 150 characters.
- YouTube: Testing-mode test-user cap and unverified-app user cap; scope sensitivity classification of `youtube.readonly`; OAuth verification requirements and timeline; whether API key alone works for `channels.list`, `playlistItems.list`, and unlisted videos; `videoPublishedAt` field; permalink field (URL pattern not from docs); exact applicability of policy clauses III.F.3.c and III.E.3.b.
- Instagram: authorize URL and flow; media list endpoint reference (404); whether `caption`/`media_product_type` work under Instagram Login; how role holders/testers are added and any cap; token refresh endpoint; App Review timelines; Instagram-specific platform policy; multi-account terms.
- All platforms: stated review durations (none found); explicit statement that linking several accounts of one person is allowed.
- Caveat on method: fetch tool summarises pages with a small model; quoted clause text and some "Available with ... only" notes could be misread and should be checked on the raw page.
