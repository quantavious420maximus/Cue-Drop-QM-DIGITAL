// The GPU button, top right: which RunPod GPUs can start now (with their price per hour and, for the tool open, how long and how much it
// took before), start one or ask for it, the countdown to the automatic stop and the stop button.
// The server keeps the RunPod key, the runs and the rules (GET/POST/DELETE /api/pod, POST /api/cerere, /api/delegat); this file only shows and asks.
import { el, icon, api, popover, closePopover, toast } from "./util.js";
import { pollGpu } from "./nav.js";
import { lang } from "./i18n.js";

const TXT = {
  ro: { plenty: "Multe libere", some: "Câteva libere", few: "Puține libere", unavailable: "Placă indisponibilă", connect: "Pornește placa video", idle: "Placa video e oprită",
    connecting: "Pornește · {g}", disconnecting: "Se oprește…", list: "Plăcile RunPod care pot porni acum, cu modelele deja pe volum. Se plătește pe oră și se oprește singură după 10 minute fără nicio generare.",
    listAsk: "Plăcile care pot porni acum. Nu o poți porni tu: cere pornirea, iar șeful departamentului sau responsabilul ales de el o pornește.",
    connectTo: "Pornește {g} · {p}", pick: "Alege o placă", ready: "{g} e pornită. Toate uneltele rulează pe ea.", starting: "{g} pornește pe RunPod. Prima pornire durează câteva minute.",
    stopping: "Placa se oprește.", since: "{p} · din {t} · {c} până acum", stop: "Oprește placa video", noneFan: "Placa video e oprită acum. Revino puțin mai târziu.",
    noFree: "RunPod nu are acum nicio placă liberă. Încearcă din nou peste un minut.", bandStart: "{g} pornește pe RunPod", bandStop: "Se oprește placa…",
    bandNow: "chiar acum", bandMin: "de {n} min", bandRest: " · {m} · prima pornire durează cam 5 minute · {p}, se plătește de acum",
    bandReady: "Placa video {g} e pornită", stopsIn: "se oprește singură în {n} min", stopsSoon: "se oprește singură acum", holdsRun: "rulează o generare, nu se oprește în timpul ei",
    holdsSave: "copiază rezultatele în galerie, apoi se oprește", soFar: "{c} până acum",
    confirmRun: "O generare rulează acum. Dacă oprești placa, generarea se pierde. Oprești totuși?", stopped: "Placa video s-a oprit. Rezultatele sunt în galerie.",
    estimate: "cam {m} min · cam {c} · din {n} măsurători", unmeasured: "încă nemăsurat pentru unealta aceasta", withLoad: "cu încărcarea modelului", plusStart: "plus pornirea plăcii, cam 5 minute, nemăsurată",
    ask: "Cere pornirea", asked: "Ai cerut pornirea la {t}. Șeful departamentului primește cererea.", askedOk: "Cererea a fost trimisă.",
    requests: "Cereri de pornire", reqLine: "{b} · {t}", notSaved: "Nu s-au putut copia în galerie", delegate: "Cine mai poate porni placa în departamentul tău",
    delegateNone: "Doar eu", delegateOk: "Salvat.", signIn: "Intră cu contul tău ca să generezi." },
  en: { plenty: "Plenty free", some: "Some free", few: "Few free", unavailable: "GPU unavailable", connect: "Start GPU", idle: "GPU is off",
    connecting: "Starting · {g}", disconnecting: "Stopping…", list: "RunPod GPUs that can start now, with the models already on the volume. Billed by the hour; it stops by itself after 10 minutes without a generation.",
    listAsk: "The GPUs that can start now. You cannot start one: ask, and your department head or the person they chose starts it.",
    connectTo: "Start {g} · {p}", pick: "Pick a GPU", ready: "{g} is on. Every app runs on it.", starting: "{g} is starting on RunPod. The first start takes a few minutes.",
    stopping: "The GPU is stopping.", since: "{p} · since {t} · {c} so far", stop: "Stop the GPU", noneFan: "The GPU is off right now. Come back a little later.",
    noFree: "RunPod has no GPU free right now. Try again in a minute.", bandStart: "{g} is starting on RunPod", bandStop: "Stopping the GPU…",
    bandNow: "just now", bandMin: "{n} min so far", bandRest: " · {m} · the first start takes about 5 minutes · {p}, billed from now",
    bandReady: "GPU {g} is on", stopsIn: "stops by itself in {n} min", stopsSoon: "stops by itself now", holdsRun: "a generation is running, it will not stop during it",
    holdsSave: "copying results to the gallery, then it stops", soFar: "{c} so far",
    confirmRun: "A generation is running. Stopping the GPU loses it. Stop anyway?", stopped: "The GPU stopped. The results are in the gallery.",
    estimate: "about {m} min · about {c} · from {n} runs", unmeasured: "not measured yet for this app", withLoad: "with loading the model", plusStart: "plus starting the GPU, about 5 minutes, not measured",
    ask: "Ask to start it", asked: "You asked at {t}. Your department head has the request.", askedOk: "Request sent.",
    requests: "Requests to start", reqLine: "{b} · {t}", notSaved: "Could not be copied to the gallery", delegate: "Who else may start the GPU in your department",
    delegateNone: "Only me", delegateOk: "Saved.", signIn: "Sign in with your account to generate." },
};
const tx = (k, v = {}) => (TXT[lang] ?? TXT.en)[k].replace(/\{(\w+)\}/g, (_, x) => v[x] ?? "");

const state = { data: null, timer: null, picked: null };
const listeners = new Set();
const AVAIL = () => ({ HIGH: tx("plenty"), MEDIUM: tx("some"), LOW: tx("few") });
const usd = (n) => `$${n.toFixed(2)}/h`;
const money = (n) => `$${(n ?? 0).toFixed(2)}`;
const hhmm = (iso) => new Date(iso).toLocaleTimeString(lang, { hour: "2-digit", minute: "2-digit" });
/** The tool open now (`#/app/<id>`), for the estimates. */
const toolNow = () => (/^#\/app\/([a-z0-9-]+)/.exec(location.hash) || [])[1] || "";

async function poll() {
  clearTimeout(state.timer);
  const before = state.data?.pod?.status;
  const tool = toolNow();
  try { state.data = await api(`/api/pod${tool ? `?unealta=${tool}` : ""}`); } catch (err) { state.data = { canManage: false, pod: null, gpus: [], error: err.message }; }
  const now = state.data?.pod?.status;
  if (now !== before && (now === "ready" || before === "ready")) pollGpu();   // the apps' GPU state follows the pod
  for (const fn of listeners) fn(state.data);
  state.timer = setTimeout(poll, now === "starting" || now === "stopping" ? 4000 : now === "ready" ? 30000 : 20000);
}

const minutesLeft = (d) => (d?.stopsAt ? Math.max(0, Math.ceil((Date.parse(d.stopsAt) - Date.now()) / 60000)) : null);
function stopNote(d) {
  if (d.holds === "activ") return tx("holdsRun");
  if (d.holds === "salvare") return tx("holdsSave");
  const n = minutesLeft(d);
  return n === null ? "" : n > 0 ? tx("stopsIn", { n }) : tx("stopsSoon");
}

function label(d) {
  const pod = d?.pod;
  if (!d) return ["", "…"];
  if (!pod) return d.error && !d.gpus.length ? ["error", tx("unavailable")] : d.canManage ? ["off", tx("connect")] : ["idle", tx("idle")];
  if (pod.status === "starting") return ["waking", tx("connecting", { g: pod.gpuName })];
  if (pod.status === "stopping") return ["waking", tx("disconnecting")];
  return ["warm", `${pod.gpuName} · ${usd(pod.pricePerHour)}`];
}

async function stopGpu() {
  try {
    await api("/api/pod", { method: "DELETE" });
  } catch (err) {
    if (err.status === 409 && /generare|generation/i.test(err.message) && confirm(tx("confirmRun"))) {
      try { await api("/api/pod?fortat=1", { method: "DELETE" }); } catch (e) { toast(e.message, { error: true }); return poll(); }
    } else { toast(err.message, { error: true }); return poll(); }
  }
  toast(tx("stopped"));
  closePopover();
  poll();
}

function estimateText(d, gpuId) {
  const e = (d.estimates || []).find((x) => x.gpuId === gpuId);
  if (!e) return null;
  if (e.minutes === null) return tx("unmeasured");
  return `${tx("estimate", { m: String(e.minutes).replace(".", lang === "ro" ? "," : "."), c: money(e.cost), n: e.samples })}${e.warm ? "" : ` · ${tx("withLoad")}`}`;
}

function gpuList(d, done) {
  const mayStart = d.canManage;
  const rows = d.gpus.map((g) => {
    const est = estimateText(d, g.id);
    return el("button", {
      class: "opt pod-opt", type: "button", "aria-pressed": String(state.picked === g.id), disabled: !mayStart,
      onclick: () => { state.picked = g.id; done(); },
    }, el("span", { class: "pod-name" }, el("b", {}, g.name), el("small", {}, `${g.memory} GB · ${AVAIL()[g.availability] ?? g.availability}`), est ? el("small", { class: "pod-est" }, est) : null),
    el("span", { class: "pod-price" }, usd(g.price)));
  });
  const out = [el("p", { class: "help" }, mayStart ? tx("list") : tx("listAsk")), el("div", { class: "pod-list" }, ...rows)];
  if ((d.estimates || []).length) out.push(el("p", { class: "help" }, tx("plusStart")));
  if (mayStart) {
    const pick = d.gpus.find((g) => g.id === state.picked);
    const go = el("button", { class: "btn lime small", type: "button", disabled: !pick, onclick: async () => {
      go.disabled = true;
      try { state.data = await api("/api/pod", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ gpuId: pick.id }) }); closePopover(); poll(); }
      catch (err) { toast(err.message, { error: true }); go.disabled = false; }
    } }, icon("bolt"), pick ? tx("connectTo", { g: pick.name, p: usd(pick.price) }) : tx("pick"));
    out.push(go);
  } else if (d.canRequest) out.push(askButton(d));
  return out;
}

function askButton(d) {
  if (d.myRequest) return el("p", { class: "help" }, tx("asked", { t: hhmm(d.myRequest) }));
  const b = el("button", { class: "btn lime small", type: "button", onclick: async () => {
    b.disabled = true;
    try { await api("/api/cerere", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ tool: toolNow() || null }) }); toast(tx("askedOk")); closePopover(); poll(); }
    catch (err) { toast(err.message, { error: true }); b.disabled = false; }
  } }, icon("send"), tx("ask"));
  return b;
}

function extras(d) {
  const out = [];
  if (d.requests?.length) {
    out.push(el("p", { class: "help" }, el("b", {}, tx("requests"))),
      ...d.requests.map((r) => el("p", { class: "help" }, tx("reqLine", { b: r.byLabel, t: hhmm(r.createdAt) }) + (r.tool ? ` · ${r.tool}` : ""))));
  }
  if (d.notSaved?.length) {
    out.push(el("p", { class: "help", style: { color: "var(--bad)" } }, el("b", {}, tx("notSaved")), ...d.notSaved.map((r) => el("span", {}, ` · ${r.tool}: ${r.error || ""}`))));
  }
  if (d.delegate) {
    const sel = el("select", { class: "input", onchange: async () => {
      try { await api("/api/delegat", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ postId: sel.value || null }) }); toast(tx("delegateOk")); }
      catch (err) { toast(err.message, { error: true }); }
    } }, el("option", { value: "" }, tx("delegateNone")), ...d.delegate.options.map((o) => el("option", { value: o.id, selected: o.id === d.delegate.postId }, o.title)));
    out.push(el("label", { class: "help", style: { display: "grid", gap: "4px" } }, tx("delegate"), sel));
  }
  return out;
}

function panel(anchor) {
  const draw = () => {
    const d = state.data;
    const pod = d?.pod;
    const lines = [];
    if (!d) lines.push(el("p", { class: "help" }, "…"));
    else if (pod) {
      lines.push(el("p", { class: "help" }, pod.status === "ready" ? tx("ready", { g: pod.gpuName }) : pod.status === "starting" ? tx("starting", { g: pod.gpuName }) : tx("stopping")));
      lines.push(el("p", { class: "help" }, tx("since", { p: usd(pod.pricePerHour), t: hhmm(pod.since), c: money(d.costSoFar) })));
      if (pod.status === "ready" && stopNote(d)) lines.push(el("p", { class: "help" }, stopNote(d)));
      const est = pod.status === "ready" ? estimateText(d, pod.gpuId) : null;
      if (est) lines.push(el("p", { class: "help" }, est));
      if (d.canManage && pod.status !== "stopping") lines.push(el("button", { class: "btn small danger", type: "button", onclick: stopGpu }, icon("stop"), tx("stop")));
    } else if (d.error) lines.push(el("p", { class: "help", style: { color: "var(--bad)" } }, d.error));
    else if (!d.canManage && !d.canRequest) lines.push(el("p", { class: "help" }, d.canGenerate === false ? tx("signIn") : tx("noneFan")));
    else if (!d.gpus.length) lines.push(el("p", { class: "help" }, d.error || tx("noFree")));
    else lines.push(...gpuList(d, () => { popover(anchor, el("div", { class: "pad pod-pad" }, ...draw()), { align: "end" }); }));
    if (d) lines.push(...extras(d));
    return lines;
  };
  popover(anchor, el("div", { class: "pad pod-pad" }, ...draw()), { align: "end" });
}

/** A band under the top bar while the GPU starts, runs or stops: what is happening, when it stops by itself, what it cost, and the stop button. */
function podBanner() {
  const band = el("div", { class: "pod-band", role: "status", hidden: true });
  let tick = null;
  const draw = (d) => {
    const pod = d?.pod;
    clearInterval(tick);
    if (!pod) { band.hidden = true; return; }
    const paint = () => {
      if (pod.status === "ready") {
        band.dataset.state = "ready";
        band.replaceChildren(el("span", { class: "dot" }), el("b", {}, tx("bandReady", { g: pod.gpuName })),
          el("span", {}, ` · ${stopNote(d)} · ${tx("soFar", { c: money(d.costSoFar) })}`),
          d.canManage ? el("button", { class: "btn small danger", type: "button", style: { marginLeft: "auto" }, onclick: stopGpu }, icon("stop"), tx("stop")) : null);
        return;
      }
      delete band.dataset.state;
      const min = Math.max(0, Math.floor((Date.now() - new Date(pod.since).getTime()) / 60000));
      band.replaceChildren(el("span", { class: "dot" }), el("b", {}, pod.status === "stopping" ? tx("bandStop") : tx("bandStart", { g: pod.gpuName })),
        el("span", {}, pod.status === "stopping" ? "" : tx("bandRest", { m: min ? tx("bandMin", { n: min }) : tx("bandNow"), p: usd(pod.pricePerHour) })));
    };
    paint();
    tick = setInterval(paint, 15000);
    band.hidden = false;
  };
  listeners.add(draw);
  draw(state.data);
  return band;
}

let mainBtn = null;
/** Opens the GPU panel (a run refused because the GPU is off): the cards with the estimates for the tool open, and start or ask. */
export async function openPodPanel() {
  await poll();
  if (mainBtn) panel(mainBtn);
}

export function podButton() {
  const dot = el("span", { class: "dot" });
  const text = el("span", {});
  const btn = el("button", { class: "gpu pod", type: "button", "aria-haspopup": "dialog" }, dot, icon("chip"), text);
  mainBtn = btn;
  const draw = (d) => {
    const [cls, txt] = label(d);
    btn.className = `gpu pod ${cls}`.trim();
    text.textContent = txt;
  };
  listeners.add(draw);
  draw(state.data);
  btn.onclick = async () => { await poll(); panel(btn); };
  // the band lives under the top bar, once
  if (!document.querySelector(".pod-band")) queueMicrotask(() => { document.querySelector(".topbar")?.after(podBanner()); });
  if (!state.timer) poll();
  return btn;
}
