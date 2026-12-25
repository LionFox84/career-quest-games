/* Build-It Crew settings for the shared game shell. Loaded before shared/core.js. */
window.GAME = {
  id: "build-it-crew",
  background: "yard",   // quiet sound behind the game (BACK in shared/sounds.js)
  storageKey: "buildItCrew.v1",
  hubUrl: "../index.html",
  jobs: [
    { id: "fence", icon: () => KIT.art.icon.fence(), std: ["4MDA3"], portrait: ["think"], track: "perim" },
    { id: "tile", icon: () => KIT.art.icon.tile(), std: ["4MDA3"], portrait: ["think", "adapt"], track: "area" },
    { id: "house", icon: () => KIT.art.icon.house(), std: ["4MDA3", "ETS1_1", "ETS1_3", "ESS3_2"], portrait: ["think", "adapt", "empathy"] }
  ],
  /* Screens that play in 3D clay scenes (js/scenes-bic.js): the three jobs, Daily Job, and Endless Shift.
     Add ?flat=1 to the address for the flat pictures. */
  jobs3d: ["fence", "tile", "house", "daily", "shift"],
  /* Portrait of a Learner skills for Daily Job and Endless Shift (see shared/portrait.js) */
  modePortrait: { daily: ["think", "comm"], shift: ["think", "adapt"] },
  careers: [
    { id: "carpenter", job: "fence", art: () => KIT.art.crew.carpenter(),
      schools: [["Duncan Polytechnical", "Residential Construction Technology"], ["Fresno High", "Construction, Design, and Architecture Technology"], ["Hoover High", "Construction Technology"], ["DeWolf", "Construction Technology"]] },
    { id: "designer", job: "tile", art: () => KIT.art.crew.designer(),
      schools: [["Fresno High", "Construction, Design, and Architecture Technology"]] },
    { id: "engineer", job: "house", art: () => KIT.art.crew.engineer(),
      schools: [["Edison High", "Engineering Design & Development"], ["CART", "Engineering, Manufacturing, & Robotics"], ["Duncan Polytechnical", "Manufacturing and Product Development"]] },
    { id: "welder", job: "house", art: () => KIT.art.crew.welder(),
      schools: [["Duncan Polytechnical", "Welding Fabrication"]] }
  ],
  teacherKeys: ["teach_who", "teach_std", "teach_std_ingame", "teach_careers", "teach_portrait", "teach_adapt", "teach_modes", "teach_privacy", "teach_access"],
  coach: () => KIT.art.jo(),
  coachName: "Jo",   // shown on the speech bubble's name tab in the warm look
  brandIcon: () => KIT.art.icon.crew(),
  crewIcon: () => KIT.art.icon.crew(),
  titleScene: () => KIT.art.titleScene(),
  /* Crew Boss, the career mini game (crew.html, js/crew.js, ../shared/mini.js). It opens with the first career person
     met. tools: the tool each career hands over, which opens that career's kind of job. */
  mini: { id: "crew", url: "crew.html", back: "index.html#board", startCoins: 30, icon: () => KIT.art.icon.boss(), tools: { carpenter: "tape", designer: "blueprint", engineer: "shake", welder: "torch" } },
  /* Endless Shift "lives": hard hats (js/art-bic.js) */
  lifeIcon: () => KIT.art.life()
};
