/* Clinic Rush settings for the shared game shell. Loaded before shared/core.js. */
/* The first mission used to be saved as "shift". That name now belongs to Endless Shift, so move old stars over. */
try {
  const old = JSON.parse(localStorage.getItem("clinicRush.v1") || "{}");
  if (old.stars && old.stars.shift && !old.stars.morning) { old.stars.morning = old.stars.shift; delete old.stars.shift; localStorage.setItem("clinicRush.v1", JSON.stringify(old)); }
} catch (e) {}
window.GAME = {
  id: "clinic-rush",
  background: "clinic",   // quiet sound behind the game (BACK in shared/sounds.js)
  storageKey: "clinicRush.v1",
  hubUrl: "../index.html",
  jobs: [
    { id: "morning", icon: () => KIT.art.icon.shift(), std: ["4MDA1", "4MDA2", "4NBT5"], portrait: ["think", "comm", "empathy", "adapt"] },
    { id: "guide", icon: () => KIT.art.icon.guide(), std: ["L44b", "4NFB3", "4OAC5"], portrait: ["think", "adapt"], track: "roots" }
  ],
  /* Daily Job and Endless Shift show one 3D clay room on the small stage engine (js/replay-cr.js).
     The two shifts build the whole clinic themselves (js/world.js). Add ?flat=1 to the address for the flat pictures. */
  jobs3d: ["daily", "shift"],
  /* Portrait of a Learner skills for Daily Job and Endless Shift (see shared/portrait.js) */
  modePortrait: { daily: ["think", "comm"], shift: ["think", "adapt"] },
  /* Every adaptive skill, for the "All skills" level buttons in demo mode (see shared/demo.js) */
  demoTracks: ["time", "pulse", "dose", "convert", "walk", "roots", "frac", "breath", "pattern", "teeth"],
  /* Schools and pathway names are from the 2026-27 Fresno Unified CTE brochure */
  careers: [
    { id: "medassist", job: "morning", art: () => KIT.art.clinic.medassist(),
      schools: [["McLane High", "Medical Education & Research Academy (MERA): Medical assisting"]] },
    { id: "nurse", job: "morning", art: () => KIT.art.clinic.nurse(),
      schools: [["Duncan Polytechnical High", "Medical Academy of Science & Health (MASH): Nursing services"], ["McLane High", "MERA: Public health and patient care"]] },
    { id: "pharmtech", job: "morning", art: () => KIT.art.clinic.pharmtech(),
      schools: [["Duncan Polytechnical High", "MASH: Pharmacy technician"]] },
    { id: "labsci", job: "morning", art: () => KIT.art.clinic.labsci(),
      schools: [["Bullard High", "Biomedicine"], ["Edison High", "Biomedicine: Biomedical sciences"], ["CART", "Biomedicine"], ["CART", "Biotechnology"]] },
    { id: "pt", job: "morning", art: () => KIT.art.clinic.pt(),
      schools: [["Duncan Polytechnical High", "MASH: Rehabilitation therapy"], ["Roosevelt High", "Pathways of Medicine: Patient care and sports medicine"], ["Sunnyside High", "Health Sciences: Sports medicine"], ["Edison High", "Biomedicine: Kinesiology"]] },
    { id: "doctor", job: "guide", art: () => KIT.art.clinic.doctor(),
      schools: [["Sunnyside High", "Doctors Academy"], ["Roosevelt High", "Pathways of Medicine"], ["McLane High", "Medical Education & Research Academy (MERA)"]] },
    { id: "emt", job: "guide", art: () => KIT.art.clinic.emt(),
      schools: [["Roosevelt High", "Public Service: EMT"]] }
  ],
  /* The career mini game (wait.html). Each career person brings a part of the clinic to it. */
  mini: { id: "wait", url: "wait.html", back: "index.html#board", startCoins: 0, icon: () => KIT.art.icon.wait(),
    tools: { medassist: "desk", nurse: "vitals", pharmtech: "pharm", labsci: "lab", pt: "rehab", doctor: "spec", emt: "amb" } },
  teacherKeys: ["teach_who", "teach_std", "teach_std_ingame", "teach_adapt_cr", "teach_3d", "teach_careers", "teach_portrait_cr", "teach_modes", "teach_privacy", "teach_access"],
  coach: () => KIT.art.crCoach(),
  coachName: "Emma",   // the lead nurse, shown on the speech bubble's name tab in the warm look
  brandIcon: () => KIT.art.icon.cr(),
  crewIcon: () => KIT.art.icon.team(),
  titleScene: () => KIT.art.crTitle(),
  /* Endless Shift "lives": hearts (js/art-cr.js) */
  lifeIcon: () => KIT.art.life()
};
