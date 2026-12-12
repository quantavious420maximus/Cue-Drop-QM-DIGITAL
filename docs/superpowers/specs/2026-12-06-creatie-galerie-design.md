# Creație: GPU auto-stop, galerie, plăci cu estimări (design)

Date: 2026-12-06 · Branch: `creatie-galerie` · Status: approved (Andru: "construiește", 2026-12-06; the calls below marked "Q.M.'s call" are his to revisit)

## Intent

Creație runs its generations on one RunPod pod (`cue-drop-creatie`, `src/lib/creatie-pod.ts`). Today the pod runs until
someone presses Disconnect, and every result lives only in the pod's own history on its disk, so it is gone when the pod
is deleted. Andru wants to pay only while people are generating, and to never lose a result. The two are one feature:
stopping the pod without saving first loses the work.

This is the demo build. Andru expects the GPU to be on most of the time in practice; the auto-stop is the safety net.

## Decisions (Andru's, in the conversation)

1. **Auto-stop after 10 minutes without activity.** Never during a generation. Activity = a run started or still going.
2. **A scheduled check** stops the pod even when every tab is closed (Vercel cron; the team is on Vercel Pro, so every minute works).
3. **A clear "Oprește placa video" button**, visible while the pod is on.
4. **Gallery visibility:** clients (fans) see only their own generations. The team has one gallery per department; the
   organiser (and the owner) see all galleries.
5. **Department access (option A):** anyone signed in on their post's link may open Creație in team mode; what they
   generate goes into their department's gallery. Marketing (no department) gets its own gallery, "Marketing".
6. **Starting a stopped GPU:** a department member who presses Generate while the GPU is off sends a request to the head
   of their department, or to the person the head designated for it; that person starts the GPU.
7. **Saving approach 1:** every finished generation is copied into the gallery within seconds; the scheduled check also
   catches runs that finished with no tab open, before any stop.
8. **GPU list with estimates** when choosing a GPU, from measured runs only (see Estimates).

## Goals / non-goals / anti-goals

- Goals: the four parts above live on scena-demo.vercel.app, verified with a real generation Andru starts himself.
- Non-goals now (later, on the same base): picking a gallery file where a tool asks for an upload; characters `@nume`.
  The gallery's data shape must not block them (each item keeps its kind and mime, so images can later be offered as inputs).
- Anti-goals: the pod stopping mid-run; a stop that deletes results not yet copied; any invented time or cost figure;
  a fan seeing another person's or the team's files; Claude starting a paid GPU.

## Constraints

- Pod image is Freefield (`ghcr.io/neuregex/freefield`, not ours): no changes to it. Its history is per visitor (`ff_vid`
  cookie). Our server derives each person's cookie deterministically (`visitorCookie(passcode, who)`), so it can read any
  person's run if it knows `who` and the run id. It cannot list "all runs" on the pod.
- Each history entry has `status`, `outputs[] {file,type,name}`, `seconds` (GPU time) and `total` (wall time incl. cold start/queue).
- Storage: the existing private Supabase bucket `studio` (`src/lib/studio-blob.ts`, memory store in tests/`SCENA_PERSIST=0`).
  Copies are server to server (pod -> our function -> Supabase), so the 4.5 MB browser upload limit does not apply; the
  function limit (`maxDuration = 300`) does. Supabase per-file size limit must be checked for videos.
- Metadata goes in the app store (`withStore`, remote Supabase store online). Never write `app/.data/store.json`.
- Global volume stays (Andru's choice). Stopping = the existing `stopPod` (DELETE the pod).

## Approaches (saving)

1. **Copy each run when it finishes (chosen).** We keep our own ledger of runs (who, run id, tool, GPU, started). The UI's
   polling and the cron both drive "finished -> copy -> mark saved". A crash loses at most the run in progress.
2. Copy everything just before the stop. Simpler, but a RunPod failure loses the whole session, and the gallery fills only at the end.
3. Pod writes to storage itself. Ruled out: needs changes to an image we do not own.

## Design

### Run ledger (new, in the store)

`creatie_runs`: `{ id (pod run id), who, gallery, tool, gpuId, podId, startedAt, status, finishedAt?, seconds?, total?, savedAt?, saveError? }`.
- Written when `POST apps/:id/run` passes through `handleCreatie` (the pod answers with the entry; we record it).
- Updated whenever any `GET history/:id` passes through (UI poll), and by the cron.
- `gallery` is fixed at run time from the session: `client:<sub>` (personal), `dept:<departmentId>`, `marketing`, `organizare` (owner/organiser).

### Gallery (new)

`creatie_gallery` items: `{ id, runId, gallery, who, tool, kind (image|video|audio|other), mime, bytes, blobKey, createdAt }`.
- On a run reaching `succeeded`: for each output, fetch `history/:id/files/:file` from the pod with that person's cookie,
  upload to bucket `studio` under `creatie/<gallery>/<runId>/<file>`, add the item, set `savedAt`. Idempotent (a second
  pass skips saved outputs). Failure sets `saveError` and is retried by the next pass.
- Reading: `GET /api/studio/creatie/galerie` lists what the session may see; files served via short-lived signed reads.
  Fans: only `who` = them. Department member: their department's gallery. Marketing: `marketing`. Organiser/owner: all, grouped by gallery.
- UI: the existing "Biblioteca" page in the iframe reads our gallery instead of the pod history (the line saying history
  vanishes on disconnect is replaced). Delete from the gallery: the item's author and the organiser.

### Auto-stop

- `idleSince` = the latest of: last run finished, pod became ready. Pod is idle when no ledger run is non-terminal.
- `GET /api/cron/creatie` (Bearer `CRON_SECRET`, fails closed like `cron/clipuri`), every minute via `vercel.json` crons:
  1. poll every non-terminal ledger run on the pod (with its person's cookie), update the ledger;
  2. copy any succeeded, unsaved run;
  3. if no run is active, idle for >= 10 min, and every run is saved: `stopPod`. If a save keeps failing, do not stop;
     the pod status shows the problem to the organiser (a stuck unsaved run blocks the stop, by design: losing it is the anti-goal).
- The same check runs opportunistically on UI pod-status requests, so the timer works without waiting for cron.
- Pod status answer gains `{ stopsAt, activeRuns, costSoFar }` for the countdown.

### Stop button

Always visible in the iframe top bar while a pod exists: "Oprește placa video · se oprește singură în 7 min · $0,12 până acum".
Pressing it: saves unsaved runs first, then stops. With a run in progress it asks to confirm (the run is lost). Who may press:
owner, organiser, department heads and their delegates (the people who may start it).

### Starting the GPU and requests

- May start (see the GPU list and press Start): owner, organiser, any department head, a head's delegate.
- Others in team mode, with the GPU off: Generate shows the GPU list with estimates (read-only) and "Cere pornirea".
  The request goes to their department head and delegate; it shows in Creație for them, and on the department page, with
  a Start button. Clients (fans) cannot request; they see that the studio is closed now.
- Delegate: the head picks one post of the department as "responsabil placă video" (stored on the department).
- One pod for everyone: once it starts, every open request is marked done.

### Estimates

- From the ledger: per (tool, GPU) the median `seconds` of succeeded runs, plus per GPU the median cold part (`total - seconds`
  of a run started on a cold pod). Cost = time x the pod's price per hour at the time.
- Shown next to each GPU: "cam 6 min · cam $0,09 · din 3 măsurători". With the pod already warm on that GPU, the cold part is left out.
- No measurement for that pair: "încă nemăsurat", only the price per hour. No scaling between GPUs, no guessed figures.
- The one existing measurement (25.7 min wall, A40, first video) is seeded only if its tool id is known exactly; otherwise not.

## Calls after the builder check (Q.M.'s calls, Andru said to build without more questions)

- **Fans without their own identity** (`anon`, `client:-`): may open the studio but may not generate (no run, no gallery);
  otherwise they would share one history and one gallery.
- **A run that cannot be saved:** after 3 failed save attempts it is marked `nesalvat` (shown to the organiser) and no longer
  blocks the stop. Cost stays bounded; at worst that one result is lost.
- **Swap tools** (`SWAP_IDS`): department posts get team mode without them; only owner, organiser and marketing keep them.
- **Marketing's start requests** go to the organiser. `artist`, `echipa` and other roles keep today's fan mode, personal gallery.
- **Author of a department item** is the post (stable across link sessions), so its author can still delete it.
- **Cold time is per (tool, GPU):** "warm" means that tool already ran on the current pod.

## Left to the builder

Exact copy texts (Romanian, no em dashes), how the Biblioteca page is patched in the vendored Freefield UI, ledger pruning,
the Supabase file-size check, and test layout. Builder's calls are marked "(builder's call)" when made.
