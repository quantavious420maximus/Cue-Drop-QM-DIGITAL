# 61. Life and Pixel (AlterEgo) : what exists for LoRA training + generation, and what is missing

Date of review: 26 November 2026. Source: /Users/qmpro/Desktop/Proiecte/AlterEgo (read-only). Documents last dated 13 to 18 September 2026; nothing newer was seen. Nothing was run, no paid call, no secret value printed.

Labels: EXISTS IN CODE / DOC ONLY / NOT FOUND. "Code exists" never means "has run": the project's own documents state repeatedly that no GPU training, no paid generation and no Wan/Qwen run has ever been executed (docs/reports/runpod/trainer-release-2026-09-15/README.md "Unvalidated paid paths"; docs/product/FEATURE-STATUS-33.md rows 03 and 19).

## Headline finding (corrects the owner's picture)

More than "only the interface" exists. There is a large, deployed, never-executed pipeline in code (backend + trainer container + RunPod controller + OpenCut editor). But it is built as a multi-tenant SaaS: Supabase accounts, an always-on controller on a NAS, quote/approval flows, admin-only rental approval. It is also NOT a single proprietary engine: two different training routes exist, and generation with the trained LoRA goes through the hosted WaveSpeed API, not through own ComfyUI. For a 16-day demo, the platform stack is likely more of an obstacle than a help; the reusable parts are the trainer container, the dataset format and the Wan ComfyUI runtime spec.

## 1. Capture

- Photo upload of reference images into a private Library, then "character workbench" picks a master image and candidates, guided variations are generated in Spark (image models) and reviewed. EXISTS IN CODE. docs/director-knowledge/project/character-training.md ("Build the character"); backend/account_runpod.py routes `POST /images`, `POST /images/{id}/caption`.
- Dataset format: ZIP of RGB PNG + same-basename UTF-8 TXT caption (`image_0001.png` / `image_0001.txt`), EXIF-orientation applied, exact duplicates rejected, immutable versioned manifest with SHA256. EXISTS IN CODE. Enforced in integrations/runpod/trainer/worker.py (regex `image_\d{4}\.(png|txt)`, 8 to 200 files, i.e. 4 to 100 pairs, each PNG under 32 MP, ZIP max 200 MiB, caption 2 to 2000 chars).
- Count expected: Qwen route 4 to 100 images (docs/product/FRAME-03-RUNPOD-TRAINING.md step 2); Wan route 10 to 100 caption pairs, every caption must contain the trigger word (character-training.md "Wan training"). The "30 of 60" figure is a product example, no quality threshold is claimed (docs/knowledge/04-lora-training-infrastructure.md).
- Captions: WaveSpeed image captioner suggestions or manual (EXISTS IN CODE, backend/cloud_training_captions.py; paid per image).
- Video frames: NOT FOUND as a capture path for training. The driving video is an input to animation only.
- 3D scan: phone photogrammetry app (QR to Tailscale gateway, local Apple Object Capture then GLB) EXISTS IN CODE (docs/product/PHONE-SCAN-MVP.md, backend/scan_*.py, dashboard/public/scan-capture/) but is a separate feature; it does not feed LoRA training. First QR attempt failed on the owner's phone; cause unknown (same doc).

## 2. Training

Two routes, both coded, neither ever run.

Route A, Qwen image LoRA on RunPod (own trainer):
- Trainer: Ostris AI Toolkit, git revision `881143cbe895a9fe47a293e4cb2175d3c5342e49`, recipe id `qwen-image-lora-v2`, base model `Qwen/Qwen-Image` (original, not 2512/Edit), arch `qwen_image`, LoRA rank 16 fixed, default 2000 steps (allowed 500 to 5000), lr 1e-4, adamw8bit, bf16, uint3 quantization with `ostris/accuracy_recovery_adapters/qwen_image_torchao_uint3.safetensors`, resolutions 512/768/1024. File: integrations/runpod/trainer/worker.py (`recipe()`), Dockerfile, README.md. EXISTS IN CODE.
- Container image: published privately `ghcr.io/quantavious420maximus/lifeandpixel-lora-trainer@sha256:74a81359b4deec1e691047f8d9733f729bd38969b5f3e02f2faffa137f4cc3b1` (Linux amd64, torch 2.13.0, CUDA 13.0). Evidence: docs/reports/runpod/trainer-release-2026-09-15/README.md. Only CPU/offline checks passed.
- Hardware: RunPod Pod (not serverless), Secure Cloud, one NVIDIA GPU, minimum 24 GB VRAM, CUDA 13.0 compatible host, 100 GB temp disk; GPU chosen from a live catalog (FRAME-03 doc, trainer README). Serverless only discussed as a later option (04-lora-training-infrastructure.md).
- Config files: no static YAML; the YAML is generated inside worker.py. Container API: `GET /state`, `PUT /dataset`, `POST /train`, `GET /artifact`, per-job bearer token.
- Duration and cost as written: no training duration or per-run cost figure is stated for Route A anywhere I found. Written figures: `maxSeconds` default 7200, range 600 to 21600 (worker.py, a limit, not an estimate); customer price = provider cost x 2, disk estimate 0.10 USD/GB/month over 730 h, 100 GB (FRAME-03 doc); Runpod "10 USD ca sumă de pornire documentată" as starting allocation (docs/product/API-BUDGET.md line 16), with a note that docs recommend at least 100 USD for prepaid cards "suma obligatorie trebuie confirmată în checkout" (line 73). Per-run cost: NOT FOUND.
- Storage of the result: the backend downloads the final `<jobId>.safetensors` from the pod, checks structure and SHA, saves adapter + manifest under the character in the account's storage (binary files on the local server, not a Supabase bucket: FRAME-03 doc "Recuperare și izolare"); object path ends `/adapter.safetensors` (backend/cloud_lora.py). Downloadable via `GET /adapters/{id}/file`. EXISTS IN CODE.

Route B, Wan 2.1 14B LoRA via WaveSpeed managed trainer (the "tutorial" route, current owner-preferred per character-training.md):
- Trainer `wavespeed-ai/wan-2.1-14b-lora-trainer` (hosted by WaveSpeed, third party), defaults 3000 steps, lr 0.0001, rank 32 (steps 1000 to 10000). backend/cloud_wan_training.py. EXISTS IN CODE.
- Then private Hugging Face repo publication, then ComfyUI on RunPod. Cost: no figure for this trainer found; the budget doc only has an hypothetical Z-Image trainer example "1 x 1.25 = 1.25 USD" for 1000 steps (API-BUDGET.md line 104) and states the step count is "nu este o rețetă de training validată". Wan trainer price: NOT FOUND (price is fetched live at quote time).
- A third, older trainer (Z-Image via WaveSpeed) appears in backend/providers/wavespeed.py and API-BUDGET.md; superseded.

## 3. Licence position of the base model

NOT FOUND in the project's documents for Qwen/Qwen-Image, Wan 2.1, Wan 2.2 Animate or the Wan Animate God Mode workflow. The searches found licence notes only for OpenCut (MIT), AI Toolkit (MIT, integrations/runpod/trainer/THIRD-PARTY-NOTICES.md, which says model weights "have their own notices"), FFmpeg (GPL build), and the workflow reference folder containing an AGPL-3.0 LICENSE file (integrations/comfy/workflows/wan-character/analysis-reference/LICENSE, origin not documented). The user-supplied Wan Animate God Mode V2.5 workflow is by "HearmemanAI"; its redistribution terms are not recorded. Commercial-use status of the base models must be checked from the model cards before the demo claims anything. [verify]

## 4. Generation

- Image with trained LoRA: Qwen route only, via hosted endpoint `wavespeed-ai/qwen-image/text-to-image-lora`, route id `qwen-image-lora:wavespeed:runpod-v1`, one adapter, scale 0.05 to 1.0, sizes 1024x1024 / 768x1024 / 1024x768, fixed price 0.025 USD per image. backend/generation_specs_lora.py, backend/cloud_lora.py. EXISTS IN CODE. WaveSpeed fetches the weights through a server-signed URL (docs/research/character-lora-2026-09-15/README.md). No ComfyUI workflow file loads the Qwen LoRA. Likeness unverified.
- ComfyUI workflow files that exist (paths):
  - integrations/comfy/workflows/wan-character/manifest.json, runtime-requirements.json, README.md (the original `Wan_Animate_God_Mode_V2.5_HearmemanAI.json` and `original-archive.zip` are in `.private/`, git-ignored; `analysis-reference/Wan_Animate_V2_HearmemanAI.json` is a different public graph). Only workflow that consumes a trained LoRA (character LoRA node 464).
  - integrations/comfy/workflows/prompt-video-50s/prompt-video-50s.api.json (+ .recipe.json, .synapse.json, comfy-ui.compiled.json): Comfy Cloud partner nodes (Seedream, Kling, ByteDance image-to-video), no LoRA.
  - integrations/comfy/live/blueprints/create.yaml, edit.yaml and nano-banana2-*.json: Nano Banana 2 cloud fragments, no LoRA.
  - comfy-workspace/workflows and inputs: empty.
- Image to video:
  - Wan 2.2 Animate 14B (`wan2.2_animate_14B_bf16.safetensors`, 34.5 GB) in ComfyUI on a RunPod pod: takes a character image + a driving video (motion transfer) + the Wan LoRA, outputs an MP4. Spec: integrations/runpod/wan_runtime/runtime-spec.json (pins ComfyUI revision `b8730510db30c8858e1e5d8e126ef19eac395560`, Kijai WanVideoWrapper, WanAnimatePreprocess, etc.), Dockerfile, bootstrap.py, appliance.py. EXISTS IN CODE. It needs a driving video of someone moving; it is not text/prompt to video.
  - Hosted image-to-video routes in the Spark catalog: `wavespeed-ai/wan-2.2/i2v-480p/720p-ultra-fast`, `bytedance/seedance-v1.5-pro/image-to-video`, Kling motion control (backend/generation_specs_catalog.py). EXISTS IN CODE, third-party. Budget doc example: 8 five-second Wan 3.0 720p attempts, 40 s x 0.1 = 4.00 USD (API-BUDGET.md line 106).
- Wan 2.1 LoRA loading into the Wan 2.2 Animate backbone is explicitly UNPROVEN (character-training.md; docs/knowledge/07). Compatibility is only checked at runtime; a failure is possible.

## 5. Orchestration (backend)

All real-provider code, not demo data, but gated behind approvals and never executed with money.
- Qwen training: backend/account_runpod.py, router `create_account_runpod_router`: `/status`, `/setup`, `/catalog`, `/catalog/refresh`, `/images`, `/datasets`, `POST /quotes`, `POST /jobs`, `/jobs/{id}/cancel`, `/jobs/{id}/billing`, `/adapters/{id}/file`. RunPod REST client: backend/providers/runpod.py (pods list/get/delete, billing; `https://rest.runpod.io/v1`), backend/cloud_runpod.py. Always-on controller: backend/cloud_training_controller.py (allocates one Pod, transfers dataset, polls, imports adapter, terminates, reconciles lost responses). Only administrators can approve real rentals.
- Wan training: backend/cloud_wan_training.py (`/quotes`, `/jobs`, `/jobs/{id}/refresh`, `/cancel`), backend/wan_training_worker.py, backend/wan_artifact_hub.py (HF publication).
- Wan animation: backend/cloud_wan_animation.py (`/drafts`, `/quotes`, `/jobs`, `/refresh`, `/cancel`), backend/wan_animation_worker.py.
- Generation: backend/cloud_generation.py (`/quotes`, `/jobs`, `/jobs/{id}/refresh`, `/reconcile`, `/adapters/{id}/approve`), providers/wavespeed.py (`https://api.wavespeed.ai/api/v3`), providers/comfy.py and comfy_cloud_provider.py.
- Demo-data path: a simulated journey exists separately ("View simulated journey", `?mode=demo`; docs/product/DEMO-ENGINE-CONTRACT.md, TRAIN_LORA action). Real vs demo is mode-switched; the owner's observation "only the interface works" probably refers to this demo mode.
- Dependencies: Supabase project for accounts and RPC (`ae_cloud_lora` etc.), a NAS-hosted systemd controller (`lifepixel-training-controller.service`, mode `new_jobs_only`), Vercel frontend `lifeandpixel.com`. Reported active on 15 September; current liveness NOT verified by me. backend/tests holds 67 files (offline tests).
- Gaps documented by the project itself: no independent GPU-termination watchdog (pod can bill if controller dies), no customer wallet, Wan runtime "blocked / no confirmed install" (FEATURE-STATUS-33.md row 19).

## 6. Credentials and accounts (names only)

Env names the code reads: `RUNPOD_API_KEY`, `WAVESPEED_API_KEY`, `HF_TOKEN`, `COMFY_API_KEY`, `ELEVENLABS_API_KEY`, `ALTEREGO_SUPABASE_URL`, `ALTEREGO_SUPABASE_SECRET_KEY`, `ALTEREGO_SUPABASE_PUBLISHABLE_KEY`, `ALTEREGO_SESSION_ENCRYPTION_KEY`, `ALTEREGO_RUNPOD_TRAINER_IMAGE`, `ALTEREGO_RUNPOD_REGISTRY_ID`, `ALTEREGO_RUNPOD_RENTALS_ENABLED`, `ALTEREGO_RUNPOD_CONTROLLER_ENABLED`, `ALTEREGO_WAN_TRAINING_ENABLED`, `ALTEREGO_WAN_ANIMATION_ENABLED`, `ALTEREGO_WAN_ANIMATION_IMAGE`, `ALTEREGO_WAN_ANIMATION_REGISTRY_ID`, `ALTEREGO_WAN_HF_TOKEN`, `ALTEREGO_WAN_HF_REPOSITORIES`, `ALTEREGO_WAN_RELEASE_ID`, `ALTEREGO_WAN_ANIMATION_RELEASE_ID`, `ALTEREGO_TRAINING_CAPTIONS_ENABLED`, `ALTEREGO_SCAN_WORKER_TOKEN`, plus others for scan and memory services.
Presence check (names only):
- Shell environment of this session: none of the RUNPOD / WAVESPEED / HF / COMFY / ELEVENLABS / ALTEREGO / SUPABASE names is set.
- No `.env*` file found within 4 levels of the project.
- /Users/qmpro/Desktop/Proiecte/AlterEgo/backend/runtime/provider-env.json contains non-empty entries named: WAVESPEED_API_KEY, RUNPOD_API_KEY, COMFY_API_KEY, COMFY_BASE_URL, HUGGINGFACE_TOKEN, COMFY_CLOUD_API_KEY, HF_TOKEN. Whether these still work, have balance, or have the right scope is NOT verified (no network call made).
- Not found there: ALTEREGO_* settings, Supabase keys, ELEVENLABS_API_KEY. The ALTEREGO_* values may live in the server's own settings store ("Platform setup") or other runtime files; not checked.
- Dated facts: GHCR pull PAT for the private trainer image expires 14 December 2026, two days after the demo; RunPod registry credential id is stored in the platform settings (registry-credential.json). Image pull must be rotated or the image made accessible differently before then.

## 7. The editor (OpenCut)

- OpenCut Classic (archived upstream, MIT) at commit `cf5e79e919144200294fb9fed22a222592a0aeea`, source-modified (2 patches), built as a browser-only Vite app and embedded in the dashboard through an iframe (`dashboard/src/pages/OpenCutStudio.jsx`, host broker in integrations/opencut/shared). Not a fork repository, not a third-party service. integrations/opencut/SOURCE.json, README.md, docs/product/EDITOR-CHOICE.md. EXISTS IN CODE.
- Builds: a `dist` directory dated 15 September exists, and a tests/evidence folder includes `actual-editor-export.mp4` and browser results, which suggests the build and an export did run. I did not rebuild. Rebuild path: `npm ci --ignore-scripts` then `npm run integrate`, which publishes into `dashboard/public/opencut/`. The doc also warns that parent and iframe must be deployed together.
- Getting a clip in: manual import of uploaded video/audio/image files in the Media panel (works with real files), or "import accepted scene clip" from the storyboard through the host API (`createSceneClipEditorClient`), or importing an approved base cut. Export is a local browser download. A clip generated elsewhere can simply be uploaded manually.

## 8. Shortest path to one real run with the owner's photos

Ordered; marked R = ready, C = needs code, A = needs account or payment by the owner.

1. Collect 15 to 30 varied photos of the owner (face, angles, lighting). Doc minimum is 4 (Qwen) or 10 (Wan). R (owner action).
2. Decide the route. Fastest self-contained route is Qwen on RunPod with the existing trainer image; the Wan route needs a driving video, HF, WaveSpeed and the unproven Wan runtime. Decision, no code.
3. Check/top up RunPod balance and confirm the key in provider-env.json is valid and the funds meet the checkout minimum. A.
4. Confirm the GHCR image is pullable by RunPod (registry credential id in platform settings; PAT expires 14 Dec 2026). A (owner: verify or rotate).
5. Make dataset ZIP (PNG + TXT pairs, names `image_0001.png`, captions, trigger word prefixed): the platform flow does this, but a standalone script is a few dozen lines. C if bypassing the platform (recommended for a 16-day demo), R if the account server, Supabase and NAS controller are alive (liveness unknown).
6. Start one 24 GB+ Secure Cloud pod from the trainer image with env `AE_JOB_ID`, `AE_JOB_TOKEN` (40+ chars), `AE_DATASET_SHA256`, `AE_TRAIN_REQUEST_SHA256`, `AE_RECIPE_ID=qwen-image-lora-v2`, `AE_RENTAL_DEADLINE`; PUT dataset, POST train, poll state, GET artifact. Container API is R; the pod launch script is C (or use the platform controller, admin approval).
7. First GPU run will be the first-ever validation: Qwen model download, uint3 quantization, disk usage, final file name. Budget for failures and re-runs. R but unproven.
8. Generate test images with the LoRA. Existing route = WaveSpeed hosted LoRA endpoint (needs `WAVESPEED_API_KEY` funds and a public/signed URL for the safetensors): R inside the platform, C outside it. A truly own-engine route (ComfyUI with a Qwen-Image workflow and LoRA loader on a RunPod pod) has NO workflow file: C.
9. Image to short video: simplest = hosted WaveSpeed image-to-video (Wan 2.2 i2v or Seedance) from the generated image: R in the platform catalog, A (WaveSpeed funds). The own-engine Wan 2.2 Animate route needs a driving video, a Wan LoRA (Route B training), HF repo and an unproven loader match: C plus A.
10. Edit/assemble in OpenCut: upload clips manually, export MP4. R.
11. Licence check of Qwen-Image, Wan and the HearmemanAI workflow terms before presenting as "proprietary engine". A (owner/legal), project holds no record.

## 9. Not determined

- Whether the Supabase project, the NAS controller, the account server (port 8775 / 8773 dashboard) and Vercel deployment are alive today; nothing newer than 18 September was seen and no network check was made.
- Whether the tokens in provider-env.json are valid, funded or scoped correctly; where the ALTEREGO_* and Supabase secrets are kept.
- Actual training time and cost for either trainer; no measurement exists anywhere.
- Whether a Qwen or Wan LoRA gives a recognizable likeness; whether a Wan 2.1 LoRA loads into the Wan 2.2 Animate backbone.
- Base-model and workflow licences (not recorded).
- Whether the OpenCut dist matches current source; I did not rebuild or open it.
- Whether the owner's "interface only" statement refers to demo mode versus the real mode; both exist.
- Contents of git-ignored `.private` files and runtime SQLite/Supabase data were not inspected.
- Source-of-truth caveat: mirror at vault-docs was not compared byte-for-byte against the original; I read the originals under Desktop/Proiecte/AlterEgo for code and docs.
