// The first ranking (judged on each tool's real example, 2026-12-06): what shows first, and which tools are utilities.
export const HERO_IDS = ["speak", "rap-video", "idol", "effects", "talking", "video", "billboard", "cinema-video", "bullet-time-splash", "volcano-ad", "music", "mural"];
export const RECOMMENDED_IDS = ["dub", "h3-video", "h3-photo", "motion-transfer", "transitions", "morph", "video-t2v", "bullet-time-scene", "cinema-studio", "create-image",
  "edit-text", "figure-3d", "glitter-sticker", "meme", "photodump", "mascot", "graffiti-ad", "giant-product", "product-shot", "headshot"];
export const UTILITY_IDS = ["edit", "remove-bg", "upscale", "upscale-video", "reframe", "expand-image", "inpaint", "video-remove-bg", "smooth", "skin-enhancer", "vfx-clean-plate", "depth-map", "sdr-hdr"];
/** 0 hero, 1 recommended, 2 utility, 3 the rest: lower shows first. */
export const tierOf = (id) => (HERO_IDS.includes(id) ? 0 : RECOMMENDED_IDS.includes(id) ? 1 : UTILITY_IDS.includes(id) ? 2 : 3);
export const rankOf = (id) => {
  const lists = [HERO_IDS, RECOMMENDED_IDS, UTILITY_IDS];
  const t = tierOf(id);
  return t * 1000 + (t < 3 ? lists[t].indexOf(id) : 500);
};
/** The four Spark categories: utilities first by their own list, the rest by the catalog's section. */
export const categoryOf = (app) => (UTILITY_IDS.includes(app.id) ? "utility" : app.section === "utility" ? "utility" : app.section);
