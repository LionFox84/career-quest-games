/* Signal Squad settings for the shared game shell. Loaded before shared/core.js. */
window.GAME = {
  id: "signal-squad",
  background: "computer",   // quiet sound behind the game (BACK in shared/sounds.js)
  storageKey: "signalSquad.v1",
  hubUrl: "../index.html",
  jobs: [
    { id: "code", icon: () => KIT.art.icon.code(), std: ["PS4_3"], portrait: ["think", "digital"], track: "code" },
    { id: "sprite", icon: () => KIT.art.icon.sprite(), std: ["4GA3", "4OAC5"], portrait: ["think"], track: "sprite" },
    { id: "robot", icon: () => KIT.art.icon.robot(), std: ["ETS1_3", "4OAA3"], portrait: ["think", "adapt"], track: "robot" }
  ],
  /* Portrait of a Learner skills for Daily Job and Endless Shift (see shared/portrait.js) */
  modePortrait: { daily: ["think", "comm"], shift: ["think", "adapt"] },
  /* Schools and pathway names are from the 2026-27 Fresno Unified CTE brochure */
  careers: [
    { id: "coder", job: "code", art: () => KIT.art.squad.coder(),
      schools: [["Edison High", "Computer Science"], ["CART", "Web Application Development"]] },
    { id: "gameart", job: "sprite", art: () => KIT.art.squad.gameart(),
      schools: [["CART", "Interactive Game Design"], ["CART", "Digital Media & Graphic Design"], ["Phoenix Secondary", "Esports Creative Media"]] },
    { id: "ux", job: "sprite", art: () => KIT.art.squad.ux(),
      schools: [["CART", "User EXperience (UX) Design"], ["Patiño School of Entrepreneurship", "Business, Entrepreneurship, & Technology (web design)"]] },
    { id: "robotics", job: "robot", art: () => KIT.art.squad.robotics(),
      schools: [["CART", "Engineering, Manufacturing, & Robotics"], ["Edison High", "Engineering Design & Development"]] }
  ],
  teacherKeys: ["teach_who", "teach_std", "teach_std_ingame", "teach_adapt_ss", "teach_careers", "teach_portrait_ss", "teach_modes", "teach_privacy", "teach_access"],
  coach: () => KIT.art.ssCoach(),
  coachName: "Austin",   // shown on the speech bubble's name tab in the warm look
  brandIcon: () => KIT.art.icon.ss(),
  crewIcon: () => KIT.art.icon.squad(),
  titleScene: () => KIT.art.ssTitle(),
  /* The career mini game (bot.html). Each career person hands over a part for it. */
  mini: { id: "bot", url: "bot.html", back: "index.html#board", startCoins: 10, icon: () => KIT.art.icon.delivery(),
    tools: { coder: "repeat", gameart: "builder", ux: "screen", robotics: "sensor" } },
  /* Endless Shift "lives": batteries */
  lifeIcon: () => KIT.s("svg", { viewBox: "0 0 40 40", "aria-hidden": "true" },
    KIT.s("rect", { x: 16, y: 3, width: 8, height: 5, rx: 1.5, fill: "#455A64" }),
    KIT.s("rect", { x: 10, y: 7, width: 20, height: 30, rx: 4, fill: "#fff", stroke: "#455A64", "stroke-width": 2.5 }),
    KIT.s("rect", { x: 13.5, y: 11, width: 13, height: 22.5, rx: 2, fill: "#43C59E" }),
    KIT.s("path", { d: "M21.5 14 L16 23 H20 L18.5 30 L24 21 H20 Z", fill: "#fff" }))
};
