/* Order Up! settings for the shared game shell. Loaded before shared/core.js. The Career Phone reads this file too
   (hub/collect.js). */
window.GAME = {
  id: "order-up",
  /* No background sound of its own: a place is heard only while the player is there (js/rush.js and js/opening.js), and
     planning in My Food Truck is quiet (Chris, 2026-12-26) */
  storageKey: "orderUp.v2",   // v1 was the test version, where a star was one group of customers in a single rush
  hubUrl: "../index.html",
  jobs: [
    { id: "market", icon: () => KIT.art.food.taco(), std: ["4NFB4"], portrait: ["think", "adapt"], track: "scoops" },
    { id: "ballpark", icon: () => KIT.art.food.burger(), std: ["4NFA2", "4OAA2"], portrait: ["think", "adapt"], track: "compare" },
    { id: "fair", icon: () => KIT.art.food.pizza(), std: ["4NFC5", "4NFC6", "4NFC7"], portrait: ["think", "adapt"], track: "money" }
  ],
  jobs3d: ["market", "ballpark", "fair", "daily", "shift", "endless", "truck"],
  /* Portrait of a Learner skills for Daily Job, Endless Shift, and Endless Rush (see shared/portrait.js) */
  modePortrait: { daily: ["think", "comm"], shift: ["think", "adapt"], endless: ["think", "adapt"] },
  /* Every adaptive skill, for the "All skills" level buttons in demo mode (see shared/demo.js) */
  demoTracks: ["scoops", "compare", "times", "money"],
  /* Schools and pathway names are from the 2026-27 Fresno Unified CTE brochure. None of them is a cooking pathway, and
     nothing in the game may say that one is offered. */
  careers: [
    { id: "owner", job: "market", art: () => KIT.art.ouCrew.owner(),
      schools: [["Patiño School of Entrepreneurship", "Launch your own business"], ["CART", "Digital Marketing & Entrepreneurship"]] },
    { id: "marketing", job: "ballpark", art: () => KIT.art.ouCrew.marketing(),
      schools: [["Bullard High", "Marketing, design, and sales"], ["Patiño School of Entrepreneurship", "Online marketing"], ["CART", "Digital Marketing & Entrepreneurship"], ["Sunnyside High", "Multimedia & Marketing"], ["DeWolf High", "Multimedia & Marketing"], ["Phoenix Secondary", "Design and Marketing"]] },
    { id: "planner", job: "ballpark", art: () => KIT.art.ouCrew.planner(),
      schools: [["Patiño School of Entrepreneurship", "Project management"]] },
    { id: "bookkeeper", job: "fair", art: () => KIT.art.ouCrew.bookkeeper(),
      schools: [["CART", "Business and Finance"]] }
  ],
  /* The career mini game (truck.html). Each career person brings a part of the business to it. */
  mini: { id: "truck", url: "truck.html", back: "index.html#board", startCoins: 0, icon: () => KIT.art.ouTruckIcon(),
    tools: { owner: "menu", marketing: "sign", planner: "party", bookkeeper: "book" } },
  teacherKeys: ["ou_teach_who", "ou_teach_std", "ou_teach_ingame", "ou_teach_time", "ou_teach_help", "ou_teach_careers", "ou_teach_privacy", "ou_teach_access"],
  coach: () => KIT.art.nico(),
  coachName: "Nico",
  brandIcon: () => KIT.art.food.taco(),
  crewIcon: () => KIT.art.ouCrewIcon(),
  titleScene: () => KIT.art.titleScene(),
  /* Endless Shift "lives": order tickets */
  lifeIcon: () => KIT.art.ouLife()
};
