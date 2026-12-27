/* The character list for the reference viewer.
   Since 2026-12-06 every 3D person here is built from KayKit Adventurers parts (see lib/kk-rig.js):
   a head and legs picked from the pack's characters, plain reshaped arms, a plain torso made in code, recoloring, and gear made in code.
   Chris approved these on 2026-12-07 and the games now use them (the games load a copy of this file).
   Skin, hair, and clothes colors are carried over from the Kenney looks so each ID is still the same person.
   Build-It Crew and Signal Squad keep 2D gameplay and show these characters as pictures. */
window.GAMES = {
  cr: { name: "Clinic Rush", style: "3D clay" },
  vg: { name: "Valley Grower", style: "3D clay" },
  bic: { name: "Build-It Crew", style: "2D gameplay, 3D character pictures" },
  ss: { name: "Signal Squad", style: "2D gameplay, 3D character pictures" },
  ou: { name: "Order Up!", style: "3D clay" },
  hub: { name: "Career Phone (game chooser)", style: "3D character picture" },
  mini: { name: "Career mini games", style: "3D in the scene, and pictures of the 3D character everywhere else" },
  kit: { name: "Shared parts", style: "Base bodies and props" }
};
window.STATUS = {
  world: "In the game, walking around",
  pic: "In the game as a picture",
  part: "Building block"
};
(function () {
  const C = [];
  const add = (o) => C.push(o);
  const P = KIT.kkParts;
  /* Clothing recipes. Every career wears a plain torso made in code (lib/kk-rig.js), not a pack body, so there are
     no belts, buckles, pouches, or ragged hems unless the job calls for one. Each recipe gives the colors, the cut of
     the torso, and the small details drawn on it (see DETAILS in viewer.js). cuff: null means short sleeves. */
  const person = (skin, hair, pants, shoes, more) => Object.assign({ skin, hair, pants, shoes: shoes || "#4A3F3A" }, more);
  const dk = (hex, k) => { const n = parseInt(hex.slice(1), 16), f = (v) => Math.round(Math.min(255, v * k)).toString(16).padStart(2, "0"); return "#" + f(n >> 16) + f((n >> 8) & 255) + f(n & 255); };
  /* scrubs: an untucked V-neck top with two hip pockets */
  const scrubs = (c) => ({ top: c, cuff: null, torso: { hem: 0.5, grow: 0.02 }, details: ["vneck", "hippockets"] });
  /* tee: a plain untucked T-shirt with a round neck */
  const tee = (c) => ({ top: c, cuff: null, torso: { hem: 0.5, grow: 0.02 }, details: ["crew"] });
  /* coat: long, open at the neck over a shirt, with buttons and pockets. len is where it ends (0.3 is knee length, 0.44 is a blazer). */
  const coat = (c, shirt, len) => ({ top: c, trim: shirt || c, cuff: dk(c, 0.93), torso: { hem: len || 0.3, coat: true, grow: 0.025 }, details: ["lapels", "buttons", "coatpockets"] });
  /* polo: short sleeves, a collar, and a short button placket, tucked in. belt adds a belt. */
  const polo = (c, collar, belt) => ({ top: c, trim: collar || dk(c, 0.86), cuff: null, torso: { hem: 0.6, belt: belt || null }, details: ["collar", "placket"] });
  /* jacket: zipped, long sleeves, with a chest patch. glove is the glove color. */
  const jacket = (c, glove, patch) => ({ top: c, cuff: dk(c, 0.85), hands: glove, accent: patch || null, torso: { hem: 0.5, grow: 0.022 }, details: patch ? ["zip", "patch"] : ["zip"] });
  /* coveralls: one color from collar to ankle, zipped, with a name patch */
  const coveralls = (c, glove, patch) => ({ top: c, pants: c, cuff: dk(c, 0.85), hands: glove, accent: patch, torso: { hem: 0.6, belt: dk(c, 0.82) }, details: ["zip", "patch", "legpockets"] });
  /* vest: a safety vest over shirt sleeves of another color, with one reflective band around the middle */
  const vest = (c, sleeve, band) => ({ top: c, sleeve, cuff: dk(sleeve, 0.9), torso: { hem: 0.56, grow: 0.03, stripe: [0.72, 0.8, band] }, details: ["zip"] });
  /* Everyday clothes for neighbors and patients, so they do not all wear the same shirt:
     striped: a T-shirt with one wide stripe around the chest. pocketTee: a T-shirt with a chest pocket. printTee: a T-shirt with a round print.
     longTee: a long-sleeved T-shirt. hoodie: a zipped hooded sweatshirt (add the "hood" extra). cardigan: open over a shirt. */
  const striped = (c, stripe) => ({ top: c, cuff: null, torso: { hem: 0.5, grow: 0.02, stripe: [0.74, 0.9, stripe || dk(c, 0.7)] }, details: ["crew"] });
  const pocketTee = (c) => ({ top: c, cuff: null, torso: { hem: 0.5, grow: 0.02 }, details: ["crew", "pocket"] });
  const printTee = (c, print) => ({ top: c, accent: print || "#F4F1EA", cuff: null, torso: { hem: 0.5, grow: 0.02 }, details: ["crew", "print"] });
  const longTee = (c) => ({ top: c, cuff: dk(c, 0.88), torso: { hem: 0.5, grow: 0.02 }, details: ["crew"] });
  const hoodie = (c) => ({ top: c, cuff: dk(c, 0.85), torso: { hem: 0.48, grow: 0.03 }, details: ["zip", "hippockets"] });
  const cardigan = (c, shirt) => ({ top: c, trim: shirt || "#F4F1EA", cuff: dk(c, 0.9), torso: { hem: 0.46, grow: 0.028 }, details: ["cardigan"] });
  /* Everyday people. The pack has only five heads, so walk-in patients and neighbors are told apart by a hair piece,
     a top, and their colors. HAIRDO lists the hair pieces that fit each head (lib/kk-gear.js). The CR-PATIENT samples
     below show every one of them, so add a sample when a head gets a new piece.
     everyday(head, mix, color, seated) picks a top and a hair piece from a whole number, the same way every time. */
  /* The wavy hair (wavyshort, wavylong) belongs to the coaches Austin and Emma, so it is not given to patients. */
  const HAIRDO = { Mage: ["bun", "ponytail", "puffs", "braids"], Rogue: ["bun", "ponytail", "puffs", "braids"], Knight: ["mustache", "beanie"], Barbarian: ["shorthair", "beanie"], Ranger: ["beanie"] };
  const TOPS = ["tee", "polo", "striped", "pocketTee", "printTee", "longTee", "hoodie", "cardigan"];
  const TINTS = ["#C0607B", "#4E8AC9", "#5FA052", "#EDB84A", "#8E6FC0"];
  const topOf = (name, c) => ({ tee, polo, striped: (x) => striped(x, "#F4F1EA"), pocketTee, printTee, longTee, hoodie, cardigan }[name] || tee)(c);
  const everyday = (head, mix, color, seated) => {
    mix = Math.abs(mix | 0);
    let top = TOPS[mix % TOPS.length]; if (seated && top === "hoodie") top = "longTee";   // a hood does not fit against the back of a wheelchair
    const dos = HAIRDO[head] || [], a = Math.floor(mix / TOPS.length), women = dos.length > 2;
    /* Four women in five wear their hair up or braided. A man gets a hat one time in five, and otherwise the piece for his head every other time. */
    const hair = women ? [null].concat(dos)[a % 5] : a % 5 === 4 ? "beanie" : a % 2 && dos[0] !== "beanie" ? dos[0] : null;
    const extras = (hair ? [hair] : []).concat(top === "hoodie" ? ["hood"] : []);
    return { clothes: topOf(top, color), extras, tint: { beanie: TINTS[mix % TINTS.length], tie: TINTS[(mix + 2) % TINTS.length] }, top, hair };
  };
  /* Every career uses the pack's plainest arms (the Mage's), reshaped as a short sleeve with a bare forearm or a long sleeve.
     The pack's legs are reshaped too: trousers run straight to a low shoe, or to a plain round work boot (boots: true). */
  const kk = (head, legs, who, clothes, more) => {
    const colors = Object.assign({}, who, clothes), long = colors.cuff !== null; if (!long) colors.cuff = who.skin;
    const torso = colors.torso, details = colors.details; delete colors.torso; delete colors.details;
    more = more || {};
    if (more.stripe) { torso.stripe = [0.72, 0.8, more.stripe]; delete more.stripe; }
    return Object.assign({ parts: P(head, "Mage", "Mage", legs), colors, torso, details, arms: long ? "long" : "short", legs: more.boots ? "boot" : "shoe", bootTop: more.boots ? 0.3 : 0.155 }, more);
  };
  /* Seven skin tones, light to deep. Every game uses a spread of them. */
  const S = ["#F6D5B8", "#F1C27D", "#E0AC69", "#C68642", "#A0674B", "#8D5524", "#5E3A22"];
  const WHITE = "#F4F1EA", NAVY = "#2B5A99", DENIM = "#4E6A8A", BOOT = "#6B4A32", BLACK = "#2A2A30";

  /* ---------- Clinic Rush ---------- */
  add({ id: "CR-COACH", game: "cr", name: "Emma, lead nurse (coach)", status: "pic", extras: ["wavylong", "steth", "badge"],
    kk: kk("Rogue", "Rogue", person(S[0], "#A68058", "#2F8F92", WHITE), scrubs("#2F8F92")), notes: "Long, wavy, light brown hair. Teal scrubs, white clinic shoes, stethoscope, and ID badge. Guides the player." });
  add({ id: "CR-MEDASSIST", game: "cr", name: "Medical Assistant", status: "pic", extras: ["clipboard", "badge"],
    kk: kk("Mage", "Rogue", person(S[0], "#3E2723", "#6B5E57", WHITE), scrubs("#EDB84A")), notes: "Yellow scrubs top, ID badge, and a clipboard for check-in." });
  add({ id: "CR-NURSE", game: "cr", name: "Nurse", status: "pic", extras: ["steth", "badge"],
    kk: kk("Ranger", "Rogue", person(S[5], "#1B1B1B", "#3F78BE", WHITE), scrubs("#3F78BE")), notes: "Blue scrubs, white clinic shoes, stethoscope, and ID badge." });
  add({ id: "CR-PHARMTECH", game: "cr", name: "Pharmacy Technician", status: "pic", extras: ["pillbottle", "badge"],
    kk: kk("Barbarian", "Mage", person(S[1], "#3E2723", "#6B5E57", BLACK), coat("#F4F1EA", "#5FA052")), notes: "White pharmacy coat over a green shirt, ID badge, and a pill bottle." });
  add({ id: "CR-LABSCI", game: "cr", name: "Biomedical Lab Scientist", status: "pic", extras: ["goggles", "flask", "badge"],
    kk: kk("Rogue", "Mage", person(S[3], "#2B1B12", "#58677A", BLACK, { hands: "#7EC8E3" }), coat("#F4F1EA", "#8E6FC0")), notes: "White lab coat, safety goggles, blue lab gloves, and a flask." });
  add({ id: "CR-PT", game: "cr", name: "Physical Therapist", status: "pic", extras: ["band", "badge"],
    kk: kk("Knight", "Ranger", person(S[2], "#6D4C41", "#3F4652", WHITE), polo("#E59550", "#F4F1EA")), notes: "Orange polo with a white collar, dark athletic pants, white sneakers, and a stretch band." });
  add({ id: "CR-DOCTOR", game: "cr", name: "Doctor", status: "pic", extras: ["steth", "badge"],
    kk: kk("Mage", "Mage", person(S[6], "#1B1B1B", DENIM, BLACK), coat("#F4F1EA", "#4E8FBF")), notes: "Long white coat over a blue shirt, stethoscope, and ID badge." });
  add({ id: "CR-EMT", game: "cr", name: "Emergency Medical Technician", status: "pic", extras: ["cap", "hivis", "medbag"], cap: "#23497D", band: "#DDE3E8",
    kk: kk("Ranger", "Rogue", person(S[4], "#1B1B1B", "#23497D", BLACK), jacket(NAVY, "#7EC8E3", WHITE), { boots: true, stripe: "#DDE3E8" }), notes: "Navy uniform jacket with reflective stripes and a chest patch, navy cap, exam gloves, and a medical bag." });
  add({ id: "CR-PLAYER", game: "cr", name: "Player (student helper)", status: "world", extras: ["badge"],
    kk: kk("Knight", "Rogue", person(S[3], "#2B1B12", NAVY, "#FFC83D"), scrubs("#6FA8DC")), notes: "The character the student walks around the clinic. Light blue helper top, visitor badge, yellow shoes." });
  add({ id: "CR-PATIENT-WHEELCHAIR", game: "cr", name: "Patient with wheelchair (example)", status: "world", pose: "sit", extras: ["wheelchair"],
    kk: kk("Mage", "Ranger", person(S[2], "#3E2723", "#58677A"), polo("#E58FB0", "#F4C6D6"), { lift: 0.36 }), notes: "Seated pose from the animation pack, in a wheelchair made in code to fit it." });
  add({ id: "CR-PATIENT-CANE", game: "cr", name: "Patient with cane (example)", status: "world", extras: ["cane"],
    kk: kk("Barbarian", "Ranger", person(S[5], "#B9B4AC", "#7A6248"), polo("#86BE6B", "#A9D494", "#5B4E48")), notes: "Older patient with gray hair and a wooden cane." });
  add({ id: "CR-PATIENT-CRUTCH", game: "cr", name: "Patient with crutch (example)", status: "world", extras: ["crutch"],
    kk: kk("Knight", "Ranger", person(S[6], "#1B1B1B", "#58677A"), tee("#E59550")), notes: "Orange T-shirt. Underarm crutch on the right side." });
  add({ id: "CR-PATIENT-GLASSES", game: "cr", name: "Patient with glasses (example)", status: "world", extras: ["glasses"],
    kk: kk("Rogue", "Rogue", person(S[0], "#6D4C41", "#6B5E57"), tee("#8E6FC0")), notes: "Purple T-shirt and round glasses." });

  /* ---------- Valley Grower ---------- */
  add({ id: "VG-COACH", game: "vg", name: "Rosa (farm coach)", status: "pic", extras: ["sunhat"],
    kk: kk("Rogue", "Ranger", person(S[5], "#2B1B12", DENIM, BOOT), polo("#4F86C6", "#E8C170", "#7A5A3C"), { boots: true }), notes: "Blue work shirt with a yellow collar, leather belt, jeans, work boots, and a straw sun hat." });
  add({ id: "VG-FARMER", game: "vg", name: "Agriscientist (farmer)", status: "pic", extras: ["sunhat", "bib", "trowel"],
    kk: kk("Ranger", "Ranger", person(S[3], "#1B1B1B", DENIM, BOOT), polo("#5FA052", "#C9503F"), { boots: true }), notes: "Denim bib overalls over a green shirt with a red collar, straw sun hat, and a trowel." });
  add({ id: "VG-ENVSCI", game: "vg", name: "Environmental Scientist", status: "pic", extras: ["cap", "clipboard"], cap: "#2F8F92",
    kk: kk("Mage", "Ranger", person(S[1], "#5D4037", "#6B6A4C", BOOT), polo("#D9C9A3", "#2F8F92", "#7A5A3C"), { boots: true }), notes: "Khaki field shirt with a teal collar, leather belt, teal cap, and a clipboard." });
  add({ id: "VG-AGMECH", game: "vg", name: "Ag Mechanic", status: "pic", extras: ["cap", "wrench"], cap: "#D9604F",
    kk: kk("Barbarian", "Rogue", person(S[6], "#1B1B1B", "#5B6470", BLACK), coveralls("#5B6470", "#3A3F4A", "#D9604F"), { boots: true }), notes: "Gray coveralls with a red name patch, work gloves, red cap, and a wrench." });
  add({ id: "VG-AGBIZ", game: "vg", name: "Agribusiness Entrepreneur", status: "pic", extras: ["tablet"],
    kk: kk("Knight", "Mage", person(S[2], "#3E2723", "#6B5E57", BLACK), coat("#8E6FC0", "#F4F1EA", 0.44)), notes: "Purple blazer over a white shirt, and a tablet for orders and prices." });

  /* The three dock workers at the port (Fall, round 3). They are background people, not careers. */
  add({ id: "VG-DOCK-WALKER", game: "vg", name: "Dock worker (walks the quay)", status: "world", extras: ["hardhat", "hivis"], hat: "#FBF4E6",
    kk: kk("Barbarian", "Rogue", person(S[4], "#1B1B1B", DENIM, BOOT), vest("#F28C28", "#5B6470", "#FFF59D"), { boots: true }), notes: "Orange safety vest with yellow stripes over a gray shirt, white hard hat, jeans, and work boots. Walks back and forth along the quay." });
  add({ id: "VG-DOCK-CHECKER", game: "vg", name: "Dock worker (cargo checker)", status: "world", extras: ["hardhat", "hivis", "clipboard"], hat: "#FFC83D", band: "#E3E7EA",
    kk: kk("Mage", "Ranger", person(S[2], "#5D4037", "#6B6A4C", BOOT), vest("#C6DC3A", "#2B5A99", "#E3E7EA"), { boots: true }), notes: "Lime safety vest with silver stripes over a navy shirt, yellow hard hat, and a clipboard. Checks the crates of produce on the pier." });
  add({ id: "VG-DOCK-SIGNAL", game: "vg", name: "Dock worker (crane signaler)", status: "world", extras: ["hardhat", "hivis"], hat: "#2D6CDF",
    kk: kk("Knight", "Rogue", person(S[6], "#2B1B12", "#5B6470", BOOT), vest("#F28C28", "#F4F1EA", "#FFF59D"), { boots: true }), notes: "Orange safety vest with yellow stripes over a white shirt, blue hard hat, and gray work pants. Stands by the crane and waves to guide each lift, then waves the ship off." });

  /* ---------- Build-It Crew: flat pictures today, 3D drafts for review ---------- */
  add({ id: "BIC-COACH", game: "bic", name: "Jo (coach)", status: "pic", extras: ["hardhat", "hivis"], hat: "#FFC83D",
    kk: kk("Rogue", "Rogue", person(S[4], "#2B1B12", DENIM, BOOT), vest("#F28C28", "#3F6FA8", "#FFF59D"), { boots: true }), notes: "Orange safety vest with yellow stripes over a blue shirt, yellow hard hat, jeans, and work boots." });
  add({ id: "BIC-CARPENTER", game: "bic", name: "Carpenter", status: "pic", extras: ["hardhat", "toolbelt", "hammer"], hat: "#FFC83D",
    kk: kk("Ranger", "Ranger", person(S[2], "#6D4C41", "#7A6248", BOOT), polo("#43A047", "#2E7D32", "#7A5A3C"), { boots: true }), notes: "Green work shirt, leather tool belt with pouches, yellow hard hat, and a hammer." });
  add({ id: "BIC-DESIGNER", game: "bic", name: "Architectural Designer", status: "pic", extras: ["hardhat", "plans"], hat: "#FBF4E6",
    kk: kk("Mage", "Mage", person(S[6], "#1B1B1B", "#58677A", BLACK), coat("#5C6BC0", "#F4F1EA", 0.44)), notes: "Indigo blazer over a white shirt, white hard hat, and rolled plans." });
  add({ id: "BIC-ENGINEER", game: "bic", name: "Engineer", status: "pic", extras: ["hardhat", "hivis", "clipboard"], hat: "#2D6CDF", band: "#E3E7EA",
    kk: kk("Knight", "Rogue", person(S[3], "#3E2723", DENIM, BOOT), vest("#C6DC3A", "#ECEFF1", "#E3E7EA"), { boots: true }), notes: "Lime safety vest with silver stripes over a white shirt, blue hard hat, and a clipboard." });
  add({ id: "BIC-WELDER", game: "bic", name: "Welder", status: "pic", extras: ["weldmask", "apron"],
    kk: kk("Rogue", "Rogue", person(S[0], "#BF360C", "#5B4E48", BLACK), jacket("#37474F", "#8D6E63"), { boots: true }), notes: "Heavy dark jacket, leather apron and gloves, and a welding mask flipped up." });

  /* ---------- Signal Squad: stays 2D ---------- */
  add({ id: "SS-COACH", game: "ss", name: "Austin (squad coach)", status: "pic", extras: ["wavyshort", "glasses", "headset"],
    kk: kk("Knight", "Rogue", person(S[0], "#A68058", "#3F4652", WHITE), polo("#B4DBA8", "#F1F7EA")), notes: "Short, wavy, light brown hair, clean-shaven, and round glasses. Pale green polo, dark pants, sneakers, and a headset with a microphone." });
  add({ id: "SS-CODER", game: "ss", name: "Software Developer", status: "pic", extras: ["laptop"],
    kk: kk("Knight", "Rogue", person(S[3], "#1B1B1B", DENIM, WHITE), jacket("#26325A", null, "#7CF3D0")), notes: "Navy zip hoodie with a mint patch, jeans, sneakers, and an open laptop." });
  add({ id: "SS-GAMEART", game: "ss", name: "Game Designer", status: "pic", extras: ["cap", "pixelpad"], cap: "#7E57C2",
    kk: kk("Mage", "Rogue", person(S[1], "#6D4C41", "#58677A", "#7E57C2"), tee("#F28C28")), notes: "Orange T-shirt, purple cap and sneakers, and a drawing tablet with pixel art." });
  add({ id: "SS-UX", game: "ss", name: "UX Designer", status: "pic", extras: ["glasses", "phone"],
    kk: kk("Rogue", "Rogue", person(S[5], "#2B1B12", "#3F4652", WHITE), polo("#00897B", "#B2DFDB")), notes: "Teal polo, round glasses, and a phone showing an app mock-up." });
  add({ id: "SS-ROBOTICS", game: "ss", name: "Robotics Engineer", status: "pic", extras: ["goggles", "robot"],
    kk: kk("Barbarian", "Rogue", person(S[2], "#3E2723", "#58677A", BLACK), coveralls("#455A64", null, "#43C59E"), { boots: true }), notes: "Slate coveralls with a green patch, safety goggles, work boots, and a small robot." });

  /* ---------- Order Up! ---------- */
  add({ id: "OU-COACH", game: "ou", name: "Nico (food truck owner, coach)", status: "world", extras: ["mustache", "apron"],
    kk: kk("Knight", "Rogue", person(S[3], "#2B1B12", DENIM, BLACK), striped("#D9604F", "#F4F1EA")), notes: "Red T-shirt with a cream stripe, brown apron, jeans, and a mustache. Owns the food truck, stands in the kitchen, and guides the player." });

  add({ id: "OU-OWNER", game: "ou", name: "Small Business Owner", status: "pic", extras: ["shorthair", "cashbox"],
    kk: kk("Barbarian", "Rogue", person(S[5], "#1B1B1B", "#58677A", BLACK), cardigan("#EDB84A", "#F4F1EA")), notes: "Gold cardigan over a white shirt, slate pants, short hair, and a teal cash box with coins." });
  add({ id: "OU-MARKETING", game: "ou", name: "Marketing Specialist", status: "pic", extras: ["ponytail", "megaphone"], tint: { tie: "#2F8F92" },
    kk: kk("Mage", "Mage", person(S[2], "#3E2723", DENIM, WHITE), coat("#D9604F", "#F4F1EA", 0.44)), notes: "Coral blazer over a white shirt, jeans, sneakers, a ponytail with a teal tie, and a megaphone." });
  add({ id: "OU-PLANNER", game: "ou", name: "Event Planner", status: "pic", extras: ["headset", "clipboard"],
    kk: kk("Ranger", "Rogue", person(S[1], "#6D4C41", "#3F4652", BLACK), polo("#8E6FC0", "#EDE4FF")), notes: "Purple polo with a light collar, dark pants, a headset with a microphone, and a clipboard for the schedule." });
  add({ id: "OU-BOOKKEEPER", game: "ou", name: "Bookkeeper", status: "pic", extras: ["bun", "glasses", "ledger"],
    kk: kk("Rogue", "Mage", person(S[6], "#1B1B1B", "#6B5E57", BLACK), cardigan("#5FA052", "#FFF3D2")), notes: "Green cardigan over a cream shirt, round glasses, hair in a bun, and an open ledger with rows of numbers." });



  /* Sample walk-in patients. The game makes each patient as it goes (game/clinic-rush/js/kk-people.js) from a name,
     the color lists in world.js, and everyday() above, so no two clinics have the same people. These twelve are fixed
     examples for the viewer and for tools/model-check.js: between them they wear every hair piece on every head it
     fits, every everyday top, and every aid. */
  [["Rogue", "bun", "striped", 3, "#1B1B1B", "#6FA8DC", null], ["Rogue", "ponytail", "pocketTee", 1, "#3E2723", "#D9604F", "cane"], ["Rogue", "puffs", "printTee", 6, "#1B1B1B", "#EDB84A", null], ["Rogue", "braids", "longTee", 2, "#2B1B12", "#2F8F92", "wheelchair"],
    ["Mage", "bun", "cardigan", 5, "#8A8D91", "#8E6FC0", "glasses"], ["Mage", "ponytail", "tee", 0, "#B5793C", "#E58FB0", null], ["Mage", "puffs", "hoodie", 4, "#2B1B12", "#86BE6B", null], ["Mage", "braids", "polo", 3, "#1B1B1B", "#E59550", "crutch"],
    ["Knight", "mustache", "cardigan", 1, "#8A8D91", "#5FA052", "cane"], ["Knight", "beanie", "hoodie", 5, "#1B1B1B", "#4E8AC9", null], ["Barbarian", "shorthair", "striped", 2, "#6D4C41", "#D9604F", null], ["Ranger", "beanie", "longTee", 4, "#1B1B1B", "#86BE6B", "wheelchair"]
  ].forEach(([head, hair, top, skin, hairColor, color, aid], n) => {
    const chair = aid === "wheelchair", extras = [hair].concat(top === "hoodie" ? ["hood"] : [], aid ? [aid] : []);
    add({ id: "CR-PATIENT-" + String(n + 1).padStart(2, "0"), game: "cr", name: "Walk-in patient, sample " + (n + 1), status: "world", extras, pose: chair ? "sit" : undefined, tint: { beanie: TINTS[n % TINTS.length], tie: TINTS[(n + 2) % TINTS.length] },
      kk: kk(head, "Rogue", person(S[skin], hairColor, ["#6B5E57", "#4E6A8A", "#7A6248", "#58677A"][n % 4], "#4A3F3A"), topOf(top, color), chair ? { lift: 0.36 } : {}),
      notes: "An example of the patients Clinic Rush makes for each new clinic. This one shows the " + ({ bun: "bun", ponytail: "ponytail", puffs: "two hair puffs", braids: "braids", mustache: "mustache", beanie: "knit cap", shorthair: "short hair on the bearded head" })[hair] + " and the " + ({ tee: "plain T-shirt", polo: "polo shirt", striped: "striped T-shirt", pocketTee: "pocket T-shirt", printTee: "printed T-shirt", longTee: "long-sleeved T-shirt", hoodie: "hooded sweatshirt", cardigan: "cardigan" })[top] + (aid ? ", with " + ({ cane: "a cane", crutch: "a crutch", wheelchair: "a wheelchair", glasses: "glasses" })[aid] : "") + ". Real patients mix these parts with other colors." });
  });

  /* ---------- Career Phone (the game chooser) ---------- */
  /* Kristen greets students on the chooser. She is a nod to the CTE director for Fresno Unified (Chris, 2026-12-13). */
  add({ id: "HUB-KRISTEN", game: "hub", name: "Kristen (Career Phone guide)", status: "pic", extras: ["briefcase"],
    kk: kk("Mage", "Mage", person(S[2], "#3E2723", "#2F3E5C", BLACK), coat("#2F3E5C", "#F4F1EA", 0.44)), notes: "Navy business suit over a white shirt, and a brown briefcase like the one in the logo." });

  /* ---------- Career mini games ----------
     The ten neighbors are the customers in Crew Boss and Bot Delivery and the patients in Waiting Room (Chris,
     2026-12-13). The mini games build them from these entries (game/shared/mini-more.js, KIT.mini.NEIGHBORS), and
     tools/people-pics.js takes their pictures. After a change here run kk-sync.js, then people-pics.js. */
  add({ id: "MINI-LEE", game: "mini", name: "Mr. Lee (neighbor)", status: "world", extras: ["mustache"],
    kk: kk("Knight", "Rogue", person("#F1C27D", "#8A8D91", "#6B5E57", "#4A3F3A"), cardigan("#5FA052")), notes: "An older neighbor with gray hair and a mustache, in a green cardigan. A customer in Crew Boss and Bot Delivery and a patient in Waiting Room." });
  add({ id: "MINI-GARCIA", game: "mini", name: "Ms. Garcia (neighbor)", status: "world", extras: ["bun"],
    kk: kk("Rogue", "Rogue", person("#C68642", "#3B2416", "#6B5E57", "#4A3F3A"), striped("#6FA8DC", "#F4F1EA")), notes: "A neighbor with her hair in a bun, in a light blue striped T-shirt. A customer in Crew Boss and Bot Delivery and a patient in Waiting Room." });
  add({ id: "MINI-SINGH", game: "mini", name: "Mr. Singh (neighbor)", status: "world", extras: [],
    kk: kk("Ranger", "Rogue", person("#A56A3A", "#1B1B1B", "#6B5E57", "#4A3F3A"), polo("#8E6FC0")), notes: "A neighbor in a purple polo shirt. A customer in Crew Boss and Bot Delivery and a patient in Waiting Room." });
  add({ id: "MINI-VANG", game: "mini", name: "Ms. Vang (neighbor)", status: "world", extras: ["ponytail"],
    kk: kk("Mage", "Rogue", person("#E0AC69", "#1B1B1B", "#6B5E57", "#4A3F3A"), cardigan("#D9604F", "#FFF3C4")), notes: "A neighbor with a ponytail, in a red cardigan. A customer in Crew Boss and Bot Delivery and a patient in Waiting Room." });
  add({ id: "MINI-JOHNSON", game: "mini", name: "Mrs. Johnson (neighbor)", status: "world", extras: ["glasses"],
    kk: kk("Rogue", "Rogue", person("#5E3A22", "#8A8D91", "#6B5E57", "#4A3F3A"), pocketTee("#EDB84A")), notes: "An older neighbor with gray hair and glasses, in a yellow pocket T-shirt. A customer in Crew Boss and Bot Delivery and a patient in Waiting Room." });
  add({ id: "MINI-MOUA", game: "mini", name: "Ms. Moua (neighbor)", status: "world", extras: [],
    kk: kk("Rogue", "Rogue", person("#F1C27D", "#1B1B1B", "#6B5E57", "#4A3F3A"), longTee("#2F8F92")), notes: "A neighbor in a teal long-sleeved T-shirt. A customer in Crew Boss and Bot Delivery and a patient in Waiting Room." });
  add({ id: "MINI-YANG", game: "mini", name: "Mr. Yang (neighbor)", status: "world", extras: ["hood"],
    kk: kk("Barbarian", "Rogue", person("#E8B98A", "#3B2416", "#6B5E57", "#4A3F3A"), hoodie("#E59550")), notes: "A neighbor with a beard, in an orange hooded sweatshirt. A customer in Crew Boss and Bot Delivery and a patient in Waiting Room." });
  add({ id: "MINI-ANA", game: "mini", name: "Ana (neighbor)", status: "world", extras: ["puffs"],
    kk: kk("Mage", "Rogue", person("#C68642", "#5D4037", "#6B5E57", "#4A3F3A"), printTee("#C0607B")), notes: "A neighbor with two hair puffs, in a rose printed T-shirt. A customer in Crew Boss and Bot Delivery and a patient in Waiting Room." });
  add({ id: "MINI-LEO", game: "mini", name: "Leo (neighbor)", status: "world", extras: ["cap"], cap: "#D9604F",
    kk: kk("Knight", "Rogue", person("#8D5524", "#1B1B1B", "#6B5E57", "#4A3F3A"), striped("#4E8AC9", "#F4F1EA")), notes: "A neighbor in a blue striped T-shirt and a red ball cap. A customer in Crew Boss and Bot Delivery and a patient in Waiting Room." });
  add({ id: "MINI-MAYA", game: "mini", name: "Maya (neighbor)", status: "world", extras: ["braids"],
    kk: kk("Rogue", "Rogue", person("#F6D5B8", "#B5793C", "#6B5E57", "#4A3F3A"), tee("#7FB24A")), notes: "A neighbor with braids, in a lime green T-shirt. A customer in Crew Boss and Bot Delivery and a patient in Waiting Room." });
  /* The six looks a player picks from in Crew Boss and Waiting Room, before any clothes from the closet. The games
     build them from A.miniLooks in game/shared/art.js and dress them from each game's closet, so these entries
     show the plain look only. Keep the two lists the same. Each closet item has its own page, made in ref-wear.js. */
  add({ id: "MINI-LOOK-1", game: "mini", name: "Player look 1", status: "world", extras: [],
    kk: kk("Knight", "Rogue", person("#C68642", "#2B1B12", "#4E6A8A", "#6B4A32"), tee("#E59550")), notes: "One of the six looks a student picks for their own character in Crew Boss and Waiting Room. Shown in the plain T-shirt, before a hard hat, scrubs, or other closet items." });
  add({ id: "MINI-LOOK-2", game: "mini", name: "Player look 2", status: "world", extras: [],
    kk: kk("Mage", "Rogue", person("#F1C27D", "#5D4037", "#4E6A8A", "#6B4A32"), tee("#6FA8DC")), notes: "One of the six looks a student picks for their own character in Crew Boss and Waiting Room. Shown in the plain T-shirt, before a hard hat, scrubs, or other closet items." });
  add({ id: "MINI-LOOK-3", game: "mini", name: "Player look 3", status: "world", extras: [],
    kk: kk("Rogue", "Rogue", person("#8D5524", "#1B1B1B", "#4E6A8A", "#6B4A32"), tee("#8E6FC0")), notes: "One of the six looks a student picks for their own character in Crew Boss and Waiting Room. Shown in the plain T-shirt, before a hard hat, scrubs, or other closet items." });
  add({ id: "MINI-LOOK-4", game: "mini", name: "Player look 4", status: "world", extras: [],
    kk: kk("Ranger", "Rogue", person("#F6D5B8", "#B5793C", "#4E6A8A", "#6B4A32"), tee("#5FA052")), notes: "One of the six looks a student picks for their own character in Crew Boss and Waiting Room. Shown in the plain T-shirt, before a hard hat, scrubs, or other closet items." });
  add({ id: "MINI-LOOK-5", game: "mini", name: "Player look 5", status: "world", extras: [],
    kk: kk("Barbarian", "Rogue", person("#5E3A22", "#1B1B1B", "#4E6A8A", "#6B4A32"), tee("#D9604F")), notes: "One of the six looks a student picks for their own character in Crew Boss and Waiting Room. Shown in the plain T-shirt, before a hard hat, scrubs, or other closet items." });
  add({ id: "MINI-LOOK-6", game: "mini", name: "Player look 6", status: "world", extras: [],
    kk: kk("Mage", "Rogue", person("#E0AC69", "#6D4C41", "#4E6A8A", "#6B4A32"), tee("#EDB84A")), notes: "One of the six looks a student picks for their own character in Crew Boss and Waiting Room. Shown in the plain T-shirt, before a hard hat, scrubs, or other closet items." });

  /* ---------- Shared parts ---------- */
  [["Knight", ["Knight_Helmet", "Knight_Cape"]], ["Barbarian", ["Barbarian_BearHat"]], ["Mage", ["Mage_Hat", "Mage_Cape"]], ["Ranger", ["Ranger_Cape", "Ranger_Quiver"]], ["Rogue", ["Rogue_Cape"]], ["RogueHooded", ["RogueHooded_Cape", "RogueHooded_Mask"]], ["Mannequin_Medium", []]].forEach(([n, more]) => {
    const nice = n.replace("_Medium", "").replace("RogueHooded", "Rogue (hooded)");
    add({ id: "BASE-" + n.toUpperCase().replace("_MEDIUM", "").replace("ROGUEHOODED", "ROGUE-HOODED"), game: "kit", name: "KayKit " + nice + ", as it comes", status: "pic", kk: { parts: P(n, n, n, n, more), face: false },
      notes: n === "Mannequin_Medium" ? "The practice dummy from the animation pack. Not used for any career." : "Straight from the pack, with its own colors, hat, and cape. Careers borrow its head, body, arms, or legs." });
  });

  window.CAST = C;
  /* The clothing recipes, for code that makes people who are not on this list (Clinic Rush's walk-in patients) */
  KIT.kkRecipes = { kk, person, scrubs, tee, coat, polo, jacket, coveralls, vest, striped, pocketTee, printTee, longTee, hoodie, cardigan, everyday, skins: S };

  /* What each game still lacks, shown on the overview */
  window.GAPS = {
    cr: [
      "All seven careers and the coach have their own outfit, an ID badge or uniform detail, and a job item.",
      "The free pack has five faces (three men, two women), so faces repeat. Skin color, hair color, a hair piece (bun, ponytail, puffs, braids, mustache, short hair, or a knit cap), and eight everyday tops tell patients apart. CR-PATIENT-01 to 12 are samples.",
      "No child, teen, or older bodies. Every character has the same height and build.",
      "Every Afternoon department still shows the doctor. No separate department careers yet."
    ],
    vg: [
      "Four careers and the coach, each with its own outfit and a hat or hand tool.",
      "Hand tools are simple shapes made in code. The packs have no farm tools."
    ],
    bic: [
      "The coach and four careers are 3D characters. The game shows them as pictures; its jobs are still 2D.",
      "No characters walk around in this game yet."
    ],
    ss: [
      "The coach and four careers are 3D characters shown as pictures. Gameplay stays 2D by decision.",
      "The headset, laptop, drawing tablet, phone, and robot are simple shapes made in code."
    ],
    hub: [
      "One character: Kristen, who talks in the speech bubble on the game chooser.",
      "Shown as a picture only. She does not walk around or cheer."
    ],
    mini: [
      "Ten neighbors who are customers and patients, and the six looks a student picks from for their own character.",
      "Since 2026-12-13 each neighbor has their own top and hair: a cardigan, stripes, a hood, a bun, braids, a ponytail, puffs, a cap, glasses, or gray hair. Each kept their color.",
      "Ana, Leo, and Maya have first names like children, but every character has the same adult build.",
      "My Farm's player uses the same six looks, built in valley-grower/js/farm.js.",
      "Every closet item has its own page (MINI-WEAR-), worn by one of the six looks. Hats are shown with the plain shirt and clothes with no hat."
    ],
    kit: [
      "People: five KayKit Adventurers (Knight, Barbarian, Mage, Ranger, Rogue) plus a hooded Rogue and a practice dummy. Careers mix their heads, bodies, arms, and legs.",
      "The packs have fantasy clothes only, so every career wears a plain torso made in code: scrubs, coats, polos, jackets, coveralls, and vests with clean hems. Heads, arms, and legs come from the pack, with the arms and lower legs reshaped into plain sleeves, trouser legs, shoes, and work boots.",
      "Collars, pockets, buttons, zippers, smiles, hats, badges, the stethoscope, goggles, glasses, overalls, safety stripes, and hand tools are simple shapes made in code.",
      "The wheelchair, cane, and crutch are made in code to fit these bodies. Nothing from the Kenney pack is used here now."
    ]
  };
})();
