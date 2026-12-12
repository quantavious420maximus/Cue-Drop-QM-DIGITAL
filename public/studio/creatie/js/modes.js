// Orbit Nibiru's two ways to work: Spark (pick a tool, fill a form) and Synapse (the workflow behind a tool, as a graph you can edit).
// SPIKE: the QM bar uses the plain word search for now, and Synapse edits the graph but does not run it yet.
import { api, el, icon } from "./util.js";
import { lang } from "./i18n.js";
import { apps, byId, MODELS } from "./catalog.js";
import { exampleItem, thumb, hoverPlay } from "./media.js";
import { appCard } from "./views.js";
import { HERO_IDS, rankOf, tierOf, categoryOf } from "./ranking.js";

const RO = lang !== "en";
const L = (ro, en) => (RO ? ro : en);
const CATS = [
  { id: "image", ro: "Imagine", en: "Image", sub: ["Afișe, portrete, produse și stiluri", "Posters, portraits, products and styles"], icon: "image" },
  { id: "video", ro: "Video", en: "Video", sub: ["Clipuri din poze, efecte, scene de film", "Clips from photos, effects, film scenes"], icon: "video" },
  { id: "audio", ro: "Audio", en: "Audio", sub: ["Piese și efecte sonore", "Songs and sound effects"], icon: "audio" },
  { id: "utility", ro: "Utilitare", en: "Utilities", sub: ["Fundal, calitate, format, retuș", "Background, quality, format, retouch"], icon: "sliders" },
];
const ranked = (list) => [...list].sort((a, b) => rankOf(a.id) - rankOf(b.id));
const inCat = (cat) => ranked(apps.filter((a) => categoryOf(a) === cat));

/** The mode switch at the top: from a tool it goes to that tool's workflow and back. */
export function modeOf(hash) {
  if (hash.startsWith("#/synapse")) return "synapse";
  if (hash === "#/" || hash === "" || hash === "#") return null;
  return "spark";
}
export function switchTarget(hash) {
  const tool = /^#\/app\/([\w-]+)/.exec(hash)?.[1];
  const wf = /^#\/synapse\/([\w-]+)$/.exec(hash)?.[1];
  if (tool) return `#/synapse/${tool}`;
  if (wf && wf !== "new") return `#/app/${wf}`;
  return modeOf(hash) === "synapse" ? "#/spark" : "#/synapse";
}

// ------------------------------------------------------------------ home: choose your mode
export function modeHomeView() {
  const hero = byId.get("effects") ?? apps[0];
  const card = (mode, title, line, body, media, href) => el("a", { class: `mode-card ${mode}`, href },
    el("div", { class: "mode-media" }, media),
    el("div", { class: "mode-txt" },
      el("span", { class: "mode-kicker" }, L("Mod", "Mode")),
      el("h2", { class: "display" }, title),
      el("p", { class: "mode-line" }, line),
      el("p", { class: "mode-body" }, body),
      el("span", { class: "btn small mode-go" }, L("Intră", "Enter"), icon("chevR"))));
  const spark = thumb(exampleItem(hero), { play: "visible", useFull: true });
  // the Synapse card draws a real workflow: the one behind Pyro, laid out like in the editor
  const graph = el("div", { class: "mode-graph", "aria-hidden": "true" });
  fetch("workflows/effects.json").then((r) => r.json()).then((w) => {
    const pos = layout(w);
    const ids = Object.keys(w);
    const W = 250, H = 46;
    const xs = ids.map((i) => pos[i].x), ys = ids.map((i) => pos[i].y);
    const minX = Math.min(...xs), minY = Math.min(...ys), maxX = Math.max(...xs) + W, maxY = Math.max(...ys) + H;
    const NS = "http://www.w3.org/2000/svg";
    const svg = document.createElementNS(NS, "svg");
    svg.setAttribute("viewBox", `${minX - 20} ${minY - 20} ${maxX - minX + 40} ${maxY - minY + 40}`);
    svg.setAttribute("preserveAspectRatio", "xMidYMid meet");
    const mk = (tag, attrs, text) => { const n = document.createElementNS(NS, tag); for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, v); if (text) n.textContent = text; svg.append(n); return n; };
    for (const [id, n] of Object.entries(w)) for (const v of Object.values(n.inputs || {})) {
      if (!Array.isArray(v) || !pos[v[0]]) continue;
      const a = pos[v[0]], b = pos[id], x1 = a.x + W, y1 = a.y + H / 2, x2 = b.x, y2 = b.y + H / 2, dx = Math.max(40, (x2 - x1) / 2);
      mk("path", { d: `M${x1},${y1} C${x1 + dx},${y1} ${x2 - dx},${y2} ${x2},${y2}`, class: "mg-wire" });
    }
    for (const [id, n] of Object.entries(w)) {
      const p = pos[id];
      mk("rect", { x: p.x, y: p.y, width: W, height: H, rx: 10, class: n.class_type.startsWith("Load") ? "mg-node in" : n.class_type.startsWith("Save") ? "mg-node out" : "mg-node" });
      mk("text", { x: p.x + 14, y: p.y + 28, class: "mg-label" }, (n._meta?.title || n.class_type).slice(0, 24));
    }
    graph.append(svg);
  }).catch(() => {});
  const node = el("div", { class: "page mode-home" },
    el("h1", { class: "display mode-title" }, L("Alege cum lucrezi", "Choose your mode")),
    el("div", { class: "mode-cards" },
      card("spark", "Spark", "Choose a tool. Make it yours.", L(`${apps.length} de unelte gata de folosit. Alegi una, pui poza sau ideea, apeși Generează.`, `${apps.length} ready tools. Pick one, add your photo or idea, press Generate.`), spark, "#/spark"),
      card("synapse", "Synapse", "Shape an idea into a workflow.", L("Vezi workflow-ul complet din spatele oricărei unelte, nod cu nod, și modifică-l.", "See the full workflow behind any tool, node by node, and change it."), graph, "#/synapse")));
  return { node, active: null };
}

// ------------------------------------------------------------------ Spark home: QM bar, categories, the best 12
const WORDS = (s) => (s || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").split(/[^a-z0-9]+/).filter((w) => w.length > 2);
// words too common to tell tools apart, and Romanian words that point straight at a tool
const STOP = new Set(["vreau", "care", "poza", "poze", "foto", "imagine", "clip", "video", "una", "unui", "unei", "din", "pentru", "fac", "face", "sa", "cum", "ceva", "artistul", "artist", "fanii", "fani", "fanilor", "with", "the", "and", "from", "your", "photo", "image"]);
const HINTS = {
  speak: ["vorbeasca", "vorbeste", "spune", "mesaj", "voce", "zica"], talking: ["cante", "canta", "playback", "versuri"], "rap-video": ["rap", "videoclip", "muzical"],
  idol: ["scena", "star", "vedeta", "confetti", "lumini"], effects: ["efect", "efecte", "viral", "explodeze", "topeste"], music: ["piesa", "melodie", "jingle", "muzica"],
  sfx: ["sunet", "sunete", "efecte sonore"], "remove-bg": ["fundal", "decupeaza", "transparent"], upscale: ["mareste", "rezolutie", "calitate", "clar"], "upscale-video": ["mareste clip"],
  reframe: ["vertical", "format", "tiktok", "story", "reels"], "motion-transfer": ["dans", "danseze", "miscarea"], transitions: ["tranzitie", "aftermovie"],
  "volcano-ad": ["reclama", "sponsor", "spectaculos"], "product-shot": ["produs", "sticla", "merch"], billboard: ["panou", "billboard", "oras"],
  "edit-text": ["text", "scris", "afis"], poster: ["afis", "poster"], "create-image": ["genereaza imagine", "deseneaza"], video: ["miste", "misca", "anima", "viata"],
  dub: ["dublaj", "traduce", "limba", "engleza"], "cinema-video": ["film", "cinematic"], mural: ["zid", "graffiti", "pictat"], "glitter-sticker": ["sticker", "abtibild"],
};
function wordSearch(text) {
  const q = WORDS(text).filter((w) => !STOP.has(w));
  if (!q.length) return [];
  return apps.map((a) => {
    const hay = WORDS([a.name, a.summary, a.id.replace(/-/g, " ")].join(" "));
    const hits = q.filter((w) => hay.some((h) => h === w || (w.length > 4 && h.startsWith(w)))).length;
    const hint = q.filter((w) => (HINTS[a.id] || []).some((k) => k.startsWith(w) || w.startsWith(k.split(" ")[0]))).length;
    return { a, score: hint * 30 + hits * 10 - tierOf(a.id) * 2 };
  }).filter((x) => x.score > 0).sort((x, y) => y.score - x.score).slice(0, 3).map((x) => x.a);
}
function qmBar() {
  const out = el("div", { class: "qm-out" });
  const input = el("textarea", { class: "qm-input", rows: 2, placeholder: L("Spune-i lui QM ce vrei să creezi. De exemplu: vreau ca artistul să le spună fanilor că ne vedem vineri", "Tell QM what you want to make. For example: I want the artist to tell the fans we'll see them on Friday") });
  const note = el("p", { class: "qm-note" }, L("QM alege doar dintre uneltele reale ale studioului.", "QM only picks from the studio's real tools."));
  const show = (picks, source, limited) => {
    if (!picks.length) { out.replaceChildren(el("p", { class: "qm-none" }, L("Nu am găsit o unealtă potrivită. Încearcă să descrii altfel.", "No matching tool. Try describing it differently."))); return; }
    const [best, ...alts] = picks;
    const use = (a) => () => { sessionStorage.setItem("ff.prefill", JSON.stringify({ id: a.app.id, text: input.value })); location.hash = `#/app/${a.app.id}`; };
    note.textContent = source === "qm" ? L("Ales de QM dintre uneltele reale ale studioului.", "Picked by QM from the studio's real tools.")
      : limited ? L("Ai folosit azi toate întrebările către QM. Până mâine caut după cuvinte.", "You used all of today's questions to QM. Until tomorrow I match words.")
      : L("Căutare după cuvinte (QM nu a răspuns acum).", "Word search (QM did not answer just now).");
    out.replaceChildren(
      el("div", { class: "qm-best" },
        thumb(exampleItem(best.app) || { type: "image", card: "" }, { play: "visible" }),
        el("div", {}, el("span", { class: "qm-tag" }, "QM"), el("h3", { class: "display" }, best.app.name), el("p", {}, best.reason || best.app.summary),
          el("button", { class: "btn lime small", type: "button", onclick: use(best) }, icon("spark"), L("Folosește", "Use it")))),
      ...alts.map((a) => el("button", { class: "qm-alt", type: "button", onclick: use(a) }, el("b", {}, a.app.name), el("span", {}, a.reason || a.app.summary))));
  };
  let busy = false;
  const ask = async () => {
    const text = input.value.trim();
    if (!text || busy) return;
    busy = true;
    out.replaceChildren(el("p", { class: "qm-none" }, L("QM caută…", "QM is looking…")));
    try {
      const r = await api("/api/qm", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ text }) });
      show(r.picks.map((p) => ({ app: byId.get(p.id), reason: p.reason })).filter((p) => p.app), r.source, r.limited);
    } catch {
      show(wordSearch(text).map((a) => ({ app: a, reason: "" })), "cuvinte", false);
    } finally { busy = false; }
  };
  input.addEventListener("keydown", (e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); ask(); } });
  return el("section", { class: "qm-bar" },
    el("div", { class: "qm-row" }, el("span", { class: "qm-avatar" }, "QM"), input, el("button", { class: "btn lime", type: "button", onclick: ask }, icon("spark"), L("Întreabă", "Ask"))),
    note,
    out);
}
export function sparkHomeView() {
  const cats = CATS.map((c) => {
    const list = inCat(c.id);
    const top = list[0];
    const media = top ? thumb(exampleItem(top) || { type: "image" }, { play: "hover" }) : el("div", { class: "media" });
    const card = el("a", { class: "cat-card", href: `#/spark/${c.id}` }, media,
      el("div", { class: "cat-txt" }, el("h2", { class: "display" }, RO ? c.ro : c.en),
        el("p", {}, RO ? c.sub[0] : c.sub[1]), el("span", { class: "tag ghost" }, L(`${list.length} unelte`, `${list.length} tools`))));
    hoverPlay(card, media._video);
    return card;
  });
  const best = HERO_IDS.map((id) => byId.get(id)).filter(Boolean).map(appCard);
  const node = el("div", { class: "page spark-home" }, qmBar(),
    el("div", { class: "cat-grid" }, ...cats),
    el("div", { class: "sec-head" }, el("div", {}, el("h2", { class: "display" }, L("Cele mai bune", "The best")), el("p", {}, L("Primele 12 din top, după rezultatele reale.", "The top 12, judged on real results.")))),
    el("div", { class: "tool-grid" }, ...best));
  return { node, active: "spark" };
}
export function categoryView(cat) {
  const c = CATS.find((x) => x.id === cat) ?? CATS[0];
  const list = inCat(c.id);
  const node = el("div", { class: "page" },
    el("div", { class: "sec-head", style: { marginTop: "6px" } }, el("div", {}, el("h1", { class: "display", style: { margin: 0, fontSize: "40px" } }, RO ? c.ro : c.en), el("p", {}, `${RO ? c.sub[0] : c.sub[1]} · ${list.length} ${L("unelte", "tools")}`))),
    el("div", { class: "tool-grid" }, ...list.map((a) => { const card = appCard(a); if (tierOf(a.id) === 0) card.classList.add("hero-tier"); return card; })));
  return { node, active: cat };
}

// ------------------------------------------------------------------ Synapse: pick a workflow, then the graph
const nodeCounts = new Map();
async function nodeCount(id) {
  if (!nodeCounts.has(id)) nodeCounts.set(id, fetch(`workflows/${id}.json`).then((r) => r.json()).then((w) => Object.keys(w).length).catch(() => null));
  return nodeCounts.get(id);
}
let synCat = "all";
export function synapseHomeView() {
  const tabs = el("div", { class: "pills syn-tabs", role: "group" });
  const body = el("div");
  const card = (a) => {
    const cat = CATS.find((c) => c.id === categoryOf(a));
    const ins = (a.inputs || []).filter((x) => x.label).map((x) => x.label);
    // the main models by their own names (encoders and VAEs are parts of a model, not worth listing)
    const models = [...new Set((a.models || []).map((m) => MODELS.find((x) => (m.name || "").startsWith(x.file))?.name).filter(Boolean))];
    const nodes = el("span", { class: "wf-nodes" }, "…");
    const detail = el("div", { class: "wf-detail" },
      ins.length ? el("div", { class: "wf-row" }, el("b", {}, L("Primește", "Takes")), el("span", {}, ins.join(" · "))) : null,
      models.length ? el("div", { class: "wf-row" }, el("b", {}, L("Modele", "Models")), el("span", {}, models.slice(0, 4).join(" · ") + (models.length > 4 ? ` +${models.length - 4}` : ""))) : null,
      el("div", { class: "wf-row" }, el("b", {}, "Workflow"), nodes));
    const c = el("a", { class: `wf-card t${tierOf(a.id)}`, href: `#/synapse/${a.id}` },
      el("div", { class: "wf-top" }, el("b", { class: "display" }, a.name), el("span", { class: "tag ghost" }, cat ? (RO ? cat.ro : cat.en) : a.section)),
      el("p", { class: "wf-sum" }, a.summary),
      el("div", { class: "wf-meta" }, el("span", {}, icon("layers"), L(ins.length === 1 ? "1 câmp" : `${ins.length} câmpuri`, ins.length === 1 ? "1 field" : `${ins.length} fields`)), el("span", {}, icon("chip"), L(models.length === 1 ? "1 model" : `${models.length} modele`, models.length === 1 ? "1 model" : `${models.length} models`))),
      detail);
    c.addEventListener("mouseenter", async () => { const n = await nodeCount(a.id); nodes.textContent = n ? L(`${n} noduri`, `${n} nodes`) : "?"; });
    return c;
  };
  const draw = () => {
    tabs.replaceChildren(...[{ id: "all", ro: "Toate", en: "All" }, ...CATS].map((c) => el("button", { type: "button", "aria-pressed": String(synCat === c.id), onclick: () => { synCat = c.id; draw(); } },
      (RO ? c.ro : c.en) + (c.id === "all" ? ` · ${apps.length}` : ` · ${inCat(c.id).length}`))));
    const cats = synCat === "all" ? CATS : CATS.filter((c) => c.id === synCat);
    body.replaceChildren(...cats.flatMap((c) => [
      el("div", { class: "sec-head" }, el("div", {}, el("h2", { class: "display" }, RO ? c.ro : c.en), el("p", {}, RO ? c.sub[0] : c.sub[1]))),
      el("div", { class: "wf-grid" }, ...inCat(c.id).map(card)),
    ]));
  };
  draw();
  const mine = myWorkflows();
  const own = el("section", { class: "own" },
    el("a", { class: "own-new", href: "#/synapse/new" }, el("span", { class: "own-plus" }, "+"),
      el("div", {}, el("h2", { class: "display" }, L("Creează-ți workflow-ul", "Create your own workflow")),
        el("p", {}, L("Pornește de la zero, sau deschide orice unealtă de mai jos: poți lipi alt workflow la finalul ei, adăuga noduri, lega și modifica orice.", "Start empty, or open any tool below: chain another workflow after it, add nodes, connect and change anything.")))),
    mine.length ? el("div", { class: "own-list" }, el("b", {}, L("Workflow-urile mele", "My workflows")),
      ...mine.map((w) => el("a", { class: "own-item", href: `#/synapse/mine/${w.key}` }, el("span", {}, w.name), el("small", {}, L(`${w.nodes} noduri`, `${w.nodes} nodes`))))) : null);
  const node = el("div", { class: "page" },
    own,
    el("div", { class: "sec-head", style: { marginTop: "6px" } }, el("div", {},
      el("h1", { class: "display", style: { margin: 0, fontSize: "40px", color: "var(--syn)" } }, "Synapse"),
      el("p", {}, L("Alege o unealtă ca să-i deschizi workflow-ul complet. Treci cu mouse-ul peste un card ca să vezi ce face.", "Pick a tool to open its full workflow. Hover a card to see what it does.")))),
    tabs, body);
  return { node, active: "synapse" };
}

let bindsCache = null;
const loadBinds = async () => (bindsCache ??= await (await fetch("binds.json")).json());

/** Lay the graph out left to right: a node sits one column after the deepest node it reads from. */
function layout(wf) {
  const ids = Object.keys(wf);
  const deps = (id) => Object.values(wf[id].inputs || {}).filter((v) => Array.isArray(v) && typeof v[0] === "string" && wf[v[0]]).map((v) => v[0]);
  const depth = {};
  const visit = (id, seen = new Set()) => {
    if (depth[id] != null) return depth[id];
    if (seen.has(id)) return 0;
    seen.add(id);
    const d = deps(id);
    depth[id] = d.length ? 1 + Math.max(...d.map((x) => visit(x, seen))) : 0;
    return depth[id];
  };
  ids.forEach((id) => visit(id));
  const cols = {};
  ids.forEach((id) => (cols[depth[id]] ??= []).push(id));
  const pos = {};
  for (const [c, list] of Object.entries(cols)) {
    let y = 20;
    for (const id of list) {
      const widgets = Object.values(wf[id].inputs || {}).filter((v) => !Array.isArray(v)).length;
      pos[id] = { x: 20 + Number(c) * 300, y };
      y += 64 + Math.min(widgets, 6) * 30 + 26;
    }
  }
  return pos;
}

let paletteCache = null;
const loadPalette = async () => (paletteCache ??= await (await fetch("nodes.json")).json());
const MINE = "cd.workflows";
export const myWorkflows = () => { try { return JSON.parse(localStorage.getItem(MINE) || "[]"); } catch { return []; } };
const saveMine = (list) => localStorage.setItem(MINE, JSON.stringify(list));

/** What a tool's workflow takes in (its first photo or clip field) and gives out (its result node): what chaining needs. */
async function ends(toolId) {
  const binds = await loadBinds();
  const b = binds[toolId] || { inputs: {}, outputs: [] };
  const app = byId.get(toolId);
  const media = (app?.inputs || []).find((i) => i.type === "image" || i.type === "video");
  const inNode = media ? b.inputs[media.id]?.bind?.[0]?.node : null;
  return { inNode, inType: media?.type ?? null, outNode: b.outputs[0] ?? null };
}
const OUT_KEY = { SaveImage: "images", SaveVideo: "video", SaveAudioAdvanced: "audio", PreviewAny: "source" };

/**
 * Synapse, the editor: `<toolId>` opens a tool's workflow, `new` starts empty, `mine/<key>` opens one of yours.
 * You can move, add, delete and connect nodes, chain another tool's workflow after this one, and save it as yours.
 */
export function synapseView(path) {
  const [head, key] = path.split("/");
  const toolId = head === "new" || head === "mine" ? null : head;
  const app = toolId ? byId.get(toolId) : null;
  const canvas = el("div", { class: "syn-canvas" });
  const world = el("div", { class: "syn-world" });
  const wires = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  wires.setAttribute("class", "syn-wires");
  world.append(wires);
  canvas.append(world);
  const status = el("span", { class: "syn-status" }, L("Se încarcă…", "Loading…"));
  let name = app?.name ?? L("Workflow nou", "New workflow");
  let wf = {}, original = {}, pos = {}, boundBy = {}, outputs = new Set(), pending = null, seq = 1;
  let chained = [];   // the tools chained after the first, for the title
  const title = el("b", {}, name);
  const nextId = () => { let id; do { id = `n${seq++}`; } while (wf[id]); return id; };
  const tell = (msg) => { status.textContent = msg; };
  const summary = () => tell(L(`${Object.keys(wf).length} noduri · trage de titlu ca să muți · ● ieșire, apoi ○ intrare ca să legi`, `${Object.keys(wf).length} nodes · drag a title to move · ● output, then ○ input to connect`));

  // ---- toolbar
  const palBtn = el("button", { class: "btn small", type: "button", onclick: () => openPalette() }, icon("plus"), L("Adaugă nod", "Add node"));
  const chainBtn = el("button", { class: "btn small", type: "button", onclick: () => openChain() }, icon("send"), L("Lipește un workflow la final", "Chain a workflow"));
  const toolbar = el("div", { class: "syn-bar" },
    toolId ? el("a", { class: "btn small", href: `#/app/${toolId}` }, icon("chevL"), "Spark") : el("a", { class: "btn small", href: "#/synapse" }, icon("chevL"), "Synapse"),
    el("div", { class: "syn-title" }, title, status),
    palBtn, chainBtn,
    el("button", { class: "btn small", type: "button", onclick: () => fit() }, icon("grid"), L("Încadrează", "Fit")),
    el("button", { class: "btn small", type: "button", onclick: () => { wf = structuredClone(original); chained = []; title.textContent = name; pos = layout(wf); draw(); summary(); requestAnimationFrame(fit); } }, icon("redo"), L("Resetează", "Reset")),
    el("button", { class: "btn small", type: "button", onclick: save }, icon("check"), L("Salvează ca al meu", "Save as mine")),
    el("button", { class: "btn small", type: "button", onclick: () => {
      const a = el("a", { href: URL.createObjectURL(new Blob([JSON.stringify(wf, null, 2)], { type: "application/json" })), download: `orbit-nibiru-${(toolId || "workflow")}.json` }); a.click();
    } }, icon("download"), L("Descarcă", "Download")),
    el("button", { class: "btn lime small", type: "button", onclick: () => alert(L("Probă: rularea unui workflow editat se leagă după ce aprobi designul.", "Preview: running an edited workflow is wired after you approve the design.")) }, icon("play"), L("Rulează", "Run")));
  const side = el("aside", { class: "syn-side", hidden: true });

  // ---- pan and zoom
  let view = { x: 0, y: 0, k: 0.62 };
  const apply = () => { world.style.transform = `translate(${view.x}px, ${view.y}px) scale(${view.k})`; };
  canvas.addEventListener("wheel", (e) => { e.preventDefault(); const k = Math.min(1.6, Math.max(0.2, view.k * (e.deltaY < 0 ? 1.1 : 0.9))); view = { ...view, k }; apply(); }, { passive: false });
  canvas.addEventListener("pointerdown", (e) => {
    if (e.target.closest(".syn-node")) return;
    if (pending) { pending = null; draw(); summary(); }
    const s = { x: e.clientX - view.x, y: e.clientY - view.y };
    const move = (m) => { view = { ...view, x: m.clientX - s.x, y: m.clientY - s.y }; apply(); };
    const up = () => { removeEventListener("pointermove", move); removeEventListener("pointerup", up); };
    addEventListener("pointermove", move); addEventListener("pointerup", up);
  });
  // zoom and pan so the whole graph fits the canvas
  const fit = () => {
    const ps = Object.values(pos);
    if (!ps.length || !canvas.clientWidth) return;
    const x0 = Math.min(...ps.map((p) => p.x)), y0 = Math.min(...ps.map((p) => p.y));
    const x1 = Math.max(...ps.map((p) => p.x)) + 260, y1 = Math.max(...ps.map((p) => p.y)) + 260;
    const k = Math.max(0.15, Math.min(1, canvas.clientWidth / (x1 - x0 + 80), canvas.clientHeight / (y1 - y0 + 80)));
    view = { k, x: 40 - x0 * k, y: 30 - y0 * k }; apply();
  };
  const center = () => ({ x: (canvas.clientWidth / 2 - view.x) / view.k - 125, y: (canvas.clientHeight / 2 - view.y) / view.k - 60 });

  // ---- drawing
  function socketPos(nodeId, inputKey) {
    const box = world.querySelector(`[data-id="${CSS.escape(nodeId)}"]`);
    if (!box) return null;
    if (!inputKey) return { x: pos[nodeId].x + box.offsetWidth, y: pos[nodeId].y + 18 };
    const row = box.querySelector(`[data-in="${CSS.escape(inputKey)}"]`);
    return { x: pos[nodeId].x, y: pos[nodeId].y + (row ? row.offsetTop + row.offsetHeight / 2 : 18) };
  }
  function drawWires() {
    const paths = [];
    for (const [nid, n] of Object.entries(wf)) for (const [k, v] of Object.entries(n.inputs || {})) {
      if (!Array.isArray(v) || !wf[v[0]]) continue;
      const a = socketPos(v[0]), b = socketPos(nid, k);
      if (!a || !b) continue;
      const dx = Math.max(40, Math.abs(b.x - a.x) / 2);
      paths.push(`<path class="${chained.some((c) => nid.startsWith(c.prefix) && !v[0].startsWith(c.prefix)) ? "chain" : ""}" d="M${a.x},${a.y} C${a.x + dx},${a.y} ${b.x - dx},${b.y} ${b.x},${b.y}"/>`);
    }
    wires.innerHTML = paths.join("");
  }
  function connect(target, inputKey) {
    if (!pending || pending === target) return;
    wf[target].inputs[inputKey] = [pending, 0];
    tell(L(`Legat: #${pending} → #${target}.${inputKey}`, `Connected: #${pending} → #${target}.${inputKey}`));
    pending = null; draw();
  }
  function remove(nid) {
    delete wf[nid]; delete pos[nid];
    for (const n of Object.values(wf)) for (const [k, v] of Object.entries(n.inputs || {})) if (Array.isArray(v) && v[0] === nid) n.inputs[k] = null;
    draw(); summary();
  }
  function draw() {
    world.querySelectorAll(".syn-node").forEach((n) => n.remove());
    for (const [nid, n] of Object.entries(wf)) {
      const p = pos[nid] ??= center();
      const entries = Object.entries(n.inputs || {});
      const fields = entries.filter(([, v]) => v !== null && !Array.isArray(v));
      const linkRows = entries.filter(([, v]) => v === null || Array.isArray(v));
      const bound = boundBy[nid];
      const outSock = el("button", { class: `sock out${pending === nid ? " on" : ""}`, type: "button", title: L("Ieșire: apasă, apoi alege o intrare", "Output: click, then pick an input"),
        onclick: (e) => { e.stopPropagation(); pending = pending === nid ? null : nid; draw(); if (pending) tell(L(`Ieșirea #${nid} e aleasă: apasă pe ○ la intrarea unde vrei s-o legi.`, `Output #${nid} picked: click the ○ of the input to connect.`)); } }, "●");
      const box = el("div", { class: `syn-node${bound ? " bound" : ""}${outputs.has(nid) ? " out" : ""}${pending === nid ? " picking" : ""}`, "data-id": nid, style: { left: `${p.x}px`, top: `${p.y}px` } },
        el("div", { class: "syn-head" }, el("b", {}, n._meta?.title || n.class_type), el("small", {}, `#${nid}`),
          el("button", { class: "syn-x", type: "button", title: L("Șterge nodul", "Delete node"), onclick: (e) => { e.stopPropagation(); remove(nid); } }, "×"), outSock),
        bound ? el("div", { class: "syn-bound" }, `← ${L("din formular", "from the form")}: ${bound.join(", ")}`) : null,
        outputs.has(nid) ? el("div", { class: "syn-bound out" }, L("→ rezultatul", "→ the result")) : null,
        ...linkRows.map(([k, v]) => el("div", { class: `syn-in${v ? "" : " empty"}`, "data-in": k },
          el("button", { class: `sock in${pending ? " ready" : ""}`, type: "button", onclick: (e) => { e.stopPropagation(); connect(nid, k); } }, "○"),
          el("span", {}, k), el("small", {}, v ? `#${v[0]}` : L("neconectat", "not connected")))),
        ...fields.slice(0, 8).map(([k, v]) => el("label", { class: "syn-field", "data-in": k }, el("span", {}, k),
          typeof v === "boolean" ? el("input", { type: "checkbox", checked: v, onchange: (e) => { n.inputs[k] = e.target.checked; } })
            : el("input", { type: typeof v === "number" ? "number" : "text", value: String(v), onchange: (e) => { n.inputs[k] = typeof v === "number" ? Number(e.target.value) : e.target.value; } }))),
        fields.length > 8 ? el("small", { class: "syn-more" }, L(`+${fields.length - 8} câmpuri`, `+${fields.length - 8} fields`)) : null);
      box.querySelector(".syn-head").addEventListener("pointerdown", (e) => {
        if (e.target.closest("button")) return;
        e.preventDefault();
        const s = { x: e.clientX / view.k - p.x, y: e.clientY / view.k - p.y };
        const move = (m) => { p.x = m.clientX / view.k - s.x; p.y = m.clientY / view.k - s.y; box.style.left = `${p.x}px`; box.style.top = `${p.y}px`; drawWires(); };
        const up = () => { removeEventListener("pointermove", move); removeEventListener("pointerup", up); };
        addEventListener("pointermove", move); addEventListener("pointerup", up);
      });
      world.append(box);
    }
    requestAnimationFrame(drawWires);
  }

  // ---- add a node from the palette (every node type the 120 tools use, with their usual values)
  async function openPalette() {
    const pal = await loadPalette();
    const q = el("input", { type: "search", class: "syn-search", placeholder: L("Caută un nod (ex. Upscale, LoadImage, KSampler)", "Search a node (e.g. Upscale, LoadImage, KSampler)") });
    const list = el("div", { class: "syn-pal" });
    const drawList = () => {
      const w = q.value.trim().toLowerCase();
      list.replaceChildren(...Object.entries(pal).filter(([t, e]) => !w || t.toLowerCase().includes(w) || (e.title || "").toLowerCase().includes(w))
        .sort((a, b) => b[1].n - a[1].n).slice(0, 80).map(([t, e]) => el("button", { class: "syn-pal-item", type: "button", onclick: () => {
          const id = nextId();
          wf[id] = { class_type: t, inputs: { ...Object.fromEntries(e.links.map((k) => [k, null])), ...structuredClone(e.inputs) }, _meta: { title: e.title } };
          pos[id] = center(); draw(); tell(L(`Adăugat: ${e.title}. Leagă-l cu ● și ○.`, `Added: ${e.title}. Connect it with ● and ○.`));
        } }, el("b", {}, e.title), el("small", {}, `${t} · ${L("în", "in")} ${e.n} ${L("workflow-uri", "workflows")}`))));
    };
    q.addEventListener("input", drawList); drawList();
    side.replaceChildren(el("div", { class: "syn-side-head" }, el("b", {}, L("Adaugă un nod", "Add a node")), el("button", { class: "syn-x", type: "button", onclick: () => { side.hidden = true; } }, "×")), q, list);
    side.hidden = false; q.focus();
  }

  // ---- chain another tool's workflow after this one: its photo or clip input takes this workflow's result
  async function openChain() {
    const list = ranked(apps);
    const q = el("input", { type: "search", class: "syn-search", placeholder: L("Caută o unealtă (ex. Hi-Fi, Cutout, Pyro)", "Search a tool (e.g. Hi-Fi, Cutout, Pyro)") });
    const box = el("div", { class: "syn-pal" });
    const drawList = () => {
      const w = q.value.trim().toLowerCase();
      box.replaceChildren(...list.filter((a) => !w || `${a.name} ${a.summary}`.toLowerCase().includes(w)).slice(0, 60).map((a) => el("button", { class: "syn-pal-item", type: "button", onclick: () => chain(a.id) },
        el("b", {}, a.name), el("small", {}, a.summary))));
    };
    q.addEventListener("input", drawList); drawList();
    side.replaceChildren(el("div", { class: "syn-side-head" }, el("b", {}, L("Lipește un workflow la final", "Chain a workflow")), el("button", { class: "syn-x", type: "button", onclick: () => { side.hidden = true; } }, "×")),
      el("p", { class: "syn-hint" }, L("Rezultatul de acum intră în poza sau clipul uneltei alese. De exemplu: Encore, apoi Hi-Fi ca să mărești clipul.", "Today's result goes into the chosen tool's photo or clip. For example: Encore, then Hi-Fi to upscale the clip.")), q, box);
    side.hidden = false; q.focus();
  }
  async function chain(nextTool) {
    const w = await fetch(`workflows/${nextTool}.json`).then((r) => r.json());
    const prefix = `c${chained.length + 1}:`;
    const re = (id) => `${prefix}${id}`;
    const add = {};
    for (const [id, n] of Object.entries(w)) {
      const c = structuredClone(n);
      for (const [k, v] of Object.entries(c.inputs || {})) if (Array.isArray(v) && w[v[0]]) c.inputs[k] = [re(v[0]), v[1]];
      add[re(id)] = c;
    }
    // the result of what is on the canvas: the last chained tool's result node, or this tool's
    const lastTool = chained.length ? chained[chained.length - 1].tool : toolId;
    const lastPrefix = chained.length ? chained[chained.length - 1].prefix : "";
    const from = lastTool ? await ends(lastTool) : { outNode: null };
    const to = await ends(nextTool);
    const outNode = from.outNode ? `${lastPrefix}${from.outNode}` : null;
    const src = outNode && wf[outNode] ? wf[outNode].inputs?.[OUT_KEY[wf[outNode].class_type]] : null;
    let linked = false;
    if (src && to.inNode && add[re(to.inNode)]) {
      const loader = re(to.inNode);
      for (const n of Object.values(add)) for (const [k, v] of Object.entries(n.inputs || {})) if (Array.isArray(v) && v[0] === loader && v[1] === 0) { n.inputs[k] = [src[0], src[1]]; linked = true; }
      if (linked) delete add[loader];
    }
    const right = Math.max(0, ...Object.values(pos).map((p) => p.x)) + 420;
    const lay = layout(add);
    for (const [id, p] of Object.entries(lay)) pos[id] = { x: p.x + right, y: p.y };
    Object.assign(wf, add);
    chained.push({ tool: nextTool, prefix });
    title.textContent = [name, ...chained.map((c) => byId.get(c.tool)?.name ?? c.tool)].join(" → ");
    side.hidden = true; draw(); requestAnimationFrame(fit);
    tell(linked ? L(`Lipit: rezultatul intră acum în ${byId.get(nextTool)?.name}. Legătura nouă e evidențiată.`, `Chained: the result now feeds ${byId.get(nextTool)?.name}. The new link is highlighted.`)
      : L(`Am adăugat ${byId.get(nextTool)?.name}, dar n-am putut lega singur rezultatul. Leagă-l tu cu ● și ○.`, `Added ${byId.get(nextTool)?.name}, but could not link the result by itself. Connect it with ● and ○.`));
  }

  function save() {
    const label = prompt(L("Numele workflow-ului tău", "Your workflow's name"), title.textContent);
    if (!label) return;
    const list = myWorkflows();
    const k = key && head === "mine" ? key : `w${Date.now().toString(36)}`;
    const rec = { key: k, name: label, from: toolId, chained: chained.map((c) => c.tool), saved: new Date().toISOString(), nodes: Object.keys(wf).length, wf, pos };
    saveMine([rec, ...list.filter((x) => x.key !== k)]);
    name = label; title.textContent = label;
    tell(L("Salvat în Workflow-urile mele (pe acest browser, în probă).", "Saved to My workflows (in this browser, for the preview)."));
    if (head !== "mine") history.replaceState(null, "", `#/synapse/mine/${k}`);
  }

  (async () => {
    try {
      if (head === "mine") {
        const rec = myWorkflows().find((x) => x.key === key);
        if (!rec) { tell(L("Workflow-ul nu mai e aici.", "This workflow is gone.")); return; }
        original = structuredClone(rec.wf); wf = structuredClone(rec.wf); pos = rec.pos || layout(wf); name = rec.name; title.textContent = rec.name;
      } else if (toolId) {
        const [w, binds] = await Promise.all([fetch(`workflows/${toolId}.json`).then((r) => r.json()), loadBinds()]);
        original = w; wf = structuredClone(w);
        const b = binds[toolId] || { inputs: {}, outputs: [] };
        const labelOf = (inputId) => app?.inputs?.find((i) => i.id === inputId)?.label ?? b.inputs[inputId]?.label ?? inputId;
        for (const [inputId, info] of Object.entries(b.inputs)) for (const bind of info.bind || []) (boundBy[bind.node] ??= []).push(labelOf(inputId));
        outputs = new Set(b.outputs);
        pos = layout(wf);
      }
      draw(); apply(); summary(); requestAnimationFrame(() => requestAnimationFrame(fit));
      if (!Object.keys(wf).length) { tell(L("Workflow gol: adaugă un nod sau lipește workflow-ul unei unelte.", "Empty workflow: add a node or chain a tool's workflow.")); }
    } catch (err) { tell(String(err.message || err)); }
  })();
  const node = el("div", { class: "syn" }, toolbar, el("div", { class: "syn-body" }, canvas, side));
  return { node, active: "synapse", app: app ? { ...app, name: `${app.name} · Synapse` } : null };
}

/** After Spark opens a tool from QM, the words go into its first text box. */
export function applyPrefill() {
  const raw = sessionStorage.getItem("ff.prefill");
  if (!raw) return;
  const { id, text } = JSON.parse(raw);
  if (location.hash !== `#/app/${id}`) return;
  sessionStorage.removeItem("ff.prefill");
  setTimeout(() => {
    const box = document.querySelector("main textarea");
    if (box && text) { box.value = text; box.dispatchEvent(new Event("input", { bubbles: true })); box.focus(); }
  }, 300);
}
