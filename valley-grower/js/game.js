/* Valley Grower settings for the shared game shell. Loaded before shared/core.js. */
window.GAME = {
  id: "valley-grower",
  background: "farm",   // quiet sound behind the game (BACK in shared/sounds.js)
  storageKey: "valleyGrower.v1",
  hubUrl: "../index.html",
  jobs: [
    { id: "spring", icon: () => KIT.art.icon.spring(), std: ["4NFB3", "4NFA1"], portrait: ["think", "adapt"], track: "frac" },
    { id: "summer", icon: () => KIT.art.icon.summer(), std: ["LS1_1", "HSS447", "4NBT6"], portrait: ["think"], track: "div" },
    { id: "fall", icon: () => KIT.art.icon.fall(), std: ["4MDA2", "4OAA3", "HSS446"], portrait: ["think"], track: "money" }
  ],
  /* Screens that play in 3D clay scenes (js/scenes-*.js): the three seasons, Daily Job, and Endless Shift.
     Add ?flat=1 to the address for the flat pictures. */
  jobs3d: ["spring", "summer", "fall", "daily", "shift"],
  /* Portrait of a Learner skills for Daily Job and Endless Shift (see shared/portrait.js) */
  modePortrait: { daily: ["think", "comm"], shift: ["think", "adapt"] },
  careers: [
    { id: "farmer", job: "spring", art: () => KIT.art.growers.farmer(),
      schools: [["Sunnyside High", "Agriscience & Technology (FFA)"], ["Phoenix Secondary", "Sustainable Agriculture"]] },
    { id: "envsci", job: "summer", art: () => KIT.art.growers.envsci(),
      schools: [["CART", "Environmental Science & Field Research"]] },
    { id: "agmech", job: "summer", art: () => KIT.art.growers.agmech(),
      schools: [["Sunnyside High", "Agriculture Mechanics"]] },
    { id: "agbiz", job: "fall", art: () => KIT.art.growers.agbiz(),
      schools: [["Patiño School of Entrepreneurship", "Business, Entrepreneurship, & Technology"], ["CART", "Business and Finance"], ["Bullard High", "Business, Marketing, & Media Design"]] }
  ],
  teacherKeys: ["teach_who", "teach_std", "teach_std_ingame", "teach_careers", "teach_portrait_vg", "teach_adapt", "teach_modes", "teach_privacy", "teach_access"],
  coach: () => KIT.art.farmer(),
  coachName: "Rosa",   // shown on the speech bubble's name tab in the warm look
  brandIcon: () => KIT.art.icon.vg(),
  crewIcon: () => KIT.art.icon.growers(),
  titleScene: () => KIT.art.vgTitle(),
  /* My Farm, the career mini game (farm.html, js/farm.js, ../shared/mini.js). It opens with the first career person
     met. tools: the tool each career hands over. Only the Agriscientist's part is built so far. */
  mini: { id: "farm", url: "farm.html", back: "index.html#board", startCoins: 30, icon: () => KIT.art.icon.farm(), tools: { farmer: "soil" } },
  /* Endless Shift "lives": seed packets (js/art-vg.js) */
  lifeIcon: () => KIT.art.life()
};
