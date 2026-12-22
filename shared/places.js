/* Which picture goes with which job and career, and people cut out of their round frames.
   Pictures come from each game's js/places-*.js and its character pictures. */
(function () {
  const { h } = KIT;
  const SHORT = { "build-it-crew": "bic", "valley-grower": "vg", "signal-squad": "ss", "clinic-rush": "cr" };
  const WORK = {   // where each career person works
    carpenter: "fence", designer: "tile", engineer: "porch", welder: "steel",
    farmer: "spring", envsci: "summer", agmech: "truck", agbiz: "fall",
    coder: "code", gameart: "sprite", ux: "mini", robotics: "robot",
    medassist: "front", nurse: "exam", pharmtech: "pharm", labsci: "lab", pt: "rehab", doctor: "cardio", emt: "amb"
  };
  const HERO = { bic: "house", vg: "summer", ss: "night", cr: "morning" };
  KIT.short = KIT.GAME ? SHORT[KIT.GAME.id] : null;
  const url = (g, id) => ((KIT.places || {})[g] || {})[id];
  const pics = (g) => KIT[g + "Pics"] || {};
  const img = (src, cls) => src ? h("img", { src, alt: "", class: cls || "", draggable: "false" }) : null;
  KIT.placePic = (id, g) => img(url(g || KIT.short, id), "place-img");
  KIT.cutout = (id, g) => img(pics(g || KIT.short)[id], "cutout");
  /* Only the person's shape, in one warm color, for someone not met yet */
  KIT.shadowOf = (id, g) => { const u = pics(g || KIT.short)[id]; return u ? h("i", { class: "cutout shape", style: `-webkit-mask-image:url(${u});mask-image:url(${u})` }) : null; };
  /* A person standing in their workplace. shadow: not met yet, so only their shape shows. */
  KIT.workplace = (id, g, shadow) => h("span", { class: "workplace" + (shadow ? " shadow" : ""), "aria-hidden": "true" },
    KIT.placePic(WORK[id], g), shadow ? KIT.shadowOf(id, g) : KIT.cutout(id, g), shadow ? h("b", { class: "who" }, "?") : null);
  /* A game's poster: its place with its people in front */
  KIT.poster = (g, ids) => h("span", { class: "poster poster-" + g, "aria-hidden": "true" }, KIT.placePic(HERO[g], g),
    g === "bic" ? null : h("span", { class: "poster-people" }, ids.map((id) => KIT.cutout(id, g))));
})();
