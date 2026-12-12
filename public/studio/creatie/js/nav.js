// The chrome: the menu down the left (studios with their app menus on hover, menu.js; featured apps; the "My GPU" chip,
// gpupicker.js) and, on top at the right, the RunPod GPU button (pod.js) and Create.
import { el, icon, logoMark, api, popover, closePopover, live, IS_TEAM } from "./util.js";
import { t, lang } from "./i18n.js";
import { modeOf, switchTarget } from "./modes.js";
import { byId, FEATURED } from "./catalog.js";
import { attachMenus } from "./menu.js";
import { detect } from "./mygpu.js";
import { gpuChip } from "./gpupicker.js";
import { podButton } from "./pod.js";

export const gpuState = { data: null, listeners: new Set() };
let pollTimer = null;

async function pollGpu() {
  clearTimeout(pollTimer);
  try {
    gpuState.data = await api("/api/gpu");
  } catch {
    gpuState.data = null;
  }
  live.gpuWarm = Boolean(gpuState.data?.warm);
  for (const fn of gpuState.listeners) fn(gpuState.data);
  detect(gpuState.data);   // your own GPU or a pod: its card size becomes "My GPU" (asked once)
  const busy = gpuState.data?.waking || gpuState.data?.running;
  pollTimer = setTimeout(pollGpu, busy ? 3000 : 15000);
}

/** Build the chrome once: the menu down the left side and, on top at the right, the GPU button and Create. update() marks the current page. */
export function topbar({ onLang }) {
  gpuState.listeners.clear();   // a rebuilt bar replaces the old listeners
  const RO = lang !== "en";
  const items = [
    ["spark", "#/spark", "spark", "Spark"], ["image", "#/spark/image", "image"], ["video", "#/spark/video", "video"], ["audio", "#/spark/audio", "audio"],
    ["utility", "#/spark/utility", "sliders", RO ? "Utilitare" : "Utilities"], ["synapse", "#/synapse", "grid", "Synapse"], ["library", "#/library", "film"],
  ].filter(([key]) => IS_TEAM || key !== "synapse");
  const links = new Map();
  const nav = el("nav", { class: "nav-main", "aria-label": "Orbit Nibiru Studio" });
  for (const [key, hash, ic, label] of items) {
    const a = el("a", { href: hash }, icon(ic), el("span", {}, label ?? t(`nav.${key}`)));
    links.set(key, a);
    nav.append(a);
  }
  const vram = gpuChip();   // its panel links to the VRAM map
  links.set("vram", vram);
  // phones: the same links in a menu
  const menuBtn = el("button", { class: "icon-btn menu-btn", type: "button", "aria-label": t("nav.menu") }, icon("menu"));
  menuBtn.onclick = () => popover(menuBtn, el("div", {}, ...[...items.map(([key, hash, ic, label]) => [label ?? t(`nav.${key}`), hash, ic]), [t("nav.vram"), "#/vram", "chip"]]
    .map(([label, hash, ic]) => el("a", { class: "opt", href: hash, onclick: closePopover }, icon(ic), label))));
  // Spark | Synapse, always at hand: from a tool it opens that tool's workflow, and back
  const sw = el("div", { class: "mode-switch", role: "group", "aria-label": "Mode" },
    el("a", { href: "#/spark", "data-mode": "spark" }, icon("spark"), "Spark"),
    el("a", { href: "#/synapse", "data-mode": "synapse" }, icon("grid"), "Synapse"));
  const syncSwitch = () => {
    const m = modeOf(location.hash);
    for (const a of sw.children) {
      const on = a.dataset.mode === m;
      a.setAttribute("aria-current", on ? "page" : "false");
      a.href = on ? a.getAttribute("href") : (m ? switchTarget(location.hash) : `#/${a.dataset.mode}`);
    }
  };
  addEventListener("hashchange", syncSwitch);
  syncSwitch();
  const side = el("aside", { class: "side-nav" },
    el("a", { class: "logo", href: "#/", "aria-label": "Orbit Nibiru Studio" }, logoMark(), el("span", { class: "word" }, "Orbit Nibiru", el("small", {}, "Studio"))),
    nav,
    el("div", { class: "side-foot" }, vram));
  const top = el("header", { class: "topbar" },
    menuBtn, ...(IS_TEAM ? [sw] : []),
    el("div", { class: "nav-right" }, podButton(), el("a", { class: "btn lime small cta", href: "#/image" }, icon("spark"), t("nav.create"))));
  const bar = el("div", { class: "chrome" }, side, top);
  attachMenus(side, links);
  if (!pollTimer) pollGpu();
  void onLang;
  return {
    node: bar,
    update(active) {
      for (const [key, a] of links) {
        if (key === active) a.setAttribute("aria-current", "page");
        else a.removeAttribute("aria-current");
      }
    },
  };
}
export { pollGpu };
