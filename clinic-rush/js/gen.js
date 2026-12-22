/* Clinic generator: builds a different clinic floor plan for every shift.
   Pure data, no drawing. Everything sits on a grid of 1-meter tiles:
   0 = outside, 1 = floor, 2 = wall. A number (the "clinic number") seeds the
   random choices, so the same number always builds the same clinic.

   How a clinic is made:
   1. A main hallway runs left to right.
   2. Rooms of random width and depth line both sides of the hallway.
   3. Sometimes a side hallway branches off to a big room at the end.
   4. Room types are dealt out: the 5 rooms with patients, plus extras.
   5. Each room gets a door, furniture along its walls, and maybe a patient.
   6. The plan is checked so every patient can be reached from the entrance. */
(function () {
  const root = typeof KIT !== "undefined" ? KIT : globalThis;

  /* Small seeded random number maker (mulberry32) */
  function rng(seed) {
    let a = seed >>> 0;
    const f = function () {
      a = (a + 0x6D2B79F5) >>> 0;
      let t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
    f.int = (lo, hi) => lo + Math.floor(f() * (hi - lo + 1));
    f.pick = (arr) => arr[Math.floor(f() * arr.length)];
    f.shuffle = (arr) => { for (let i = arr.length - 1; i > 0; i--) { const j = Math.floor(f() * (i + 1)); [arr[i], arr[j]] = [arr[j], arr[i]]; } return arr; };
    return f;
  }

  const PATIENT_ROOMS = ["checkin", "exam", "pharmacy", "lab", "rehab"];
  /* The waiting area took the break room's place on 2026-12-16. Its furniture list has the same sizes in the same order,
     so every clinic number still builds the same clinic. */
  const EXTRA_ROOMS = ["supply", "waiting", "xray", "office"];
  /* The Afternoon Shift clinic has 5 departments named with medical word roots instead */
  const DEPARTMENTS = ["cardio", "derm", "pulmo", "neuro", "dent"];

  /* Furniture for each room type: [kind, tiles along the wall, tiles out from the wall] */
  const FURNITURE = {
    checkin: [["desk", 3, 1], ["chairs", 2, 1], ["chairs", 2, 1], ["plant", 1, 1]],
    exam: [["bed", 2, 1], ["cabinet", 1, 1], ["scale", 1, 1], ["sink", 1, 1]],
    pharmacy: [["shelf", 2, 1], ["shelf", 2, 1], ["counter", 2, 1], ["shelf", 2, 1]],
    lab: [["bench", 3, 1], ["fridge", 1, 1], ["shelf", 2, 1], ["sink", 1, 1]],
    rehab: [["bars", 3, 1], ["weights", 1, 1], ["ball", 1, 1], ["bike", 1, 1], ["ball", 1, 1]],
    supply: [["shelf", 2, 1], ["boxes", 1, 1], ["shelf", 2, 1], ["boxes", 1, 1]],
    waiting: [["sofa", 2, 1], ["cooler", 1, 1], ["plant", 1, 1], ["fishtank", 2, 1]],
    xray: [["bed", 2, 1], ["machine", 1, 1], ["cabinet", 1, 1]],
    office: [["desk", 3, 1], ["cabinet", 1, 1], ["plant", 1, 1], ["shelf", 2, 1]],
    cardio: [["bed", 2, 1], ["machine", 1, 1], ["cabinet", 1, 1], ["scale", 1, 1]],
    derm: [["bed", 2, 1], ["sink", 1, 1], ["cabinet", 1, 1], ["plant", 1, 1]],
    pulmo: [["bed", 2, 1], ["machine", 1, 1], ["chairs", 2, 1], ["sink", 1, 1]],
    neuro: [["desk", 3, 1], ["bed", 2, 1], ["cabinet", 1, 1], ["plant", 1, 1]],
    dent: [["bed", 2, 1], ["sink", 1, 1], ["machine", 1, 1], ["cabinet", 1, 1]]
  };

  function build(seed, plan) {
    const R = rng(seed);
    const rooms = [];
    const halls = [];   // rectangles of hallway floor
    const doors = [];   // rectangles of door floor

    /* Rooms along one side of the main hallway. side = -1 (north) or 1 (south). Hallway rows are y = 0..2. */
    function strip(side, count, branchAt) {
      let x = 1, branch = null;
      const list = [];
      for (let i = 0; i < count; i++) {
        if (i === branchAt) { branch = { x0: x, x1: x + 2 }; x += 4; }
        const w = R.int(5, 8), d = R.int(4, 6);
        list.push({ side, x0: x, x1: x + w - 1, d });
        x += w + 1;
      }
      return { list, end: x - 2, branch };
    }

    const hasBranch = R() < 0.65;
    const branchSide = R() < 0.5 ? -1 : 1;
    const nN = R.int(3, 4), nS = R.int(3, 4);
    const north = strip(-1, nN, hasBranch && branchSide === -1 ? R.int(1, nN - 1) : -1);
    const south = strip(1, nS, hasBranch && branchSide === 1 ? R.int(1, nS - 1) : -1);
    const L = Math.max(north.end, south.end);
    /* Stretch the last room on the shorter side so both sides end together */
    [north, south].forEach((s) => { s.list[s.list.length - 1].x1 += L - s.end; });
    halls.push({ x0: 1, y0: 0, x1: L, y1: 2 });

    [north, south].forEach((s) => {
      s.list.forEach((r) => {
        const room = r.side < 0
          ? { x0: r.x0, x1: r.x1, y0: -1 - r.d, y1: -2, doorSide: "S" }
          : { x0: r.x0, x1: r.x1, y0: 4, y1: 3 + r.d, doorSide: "N" };
        const dx = R.int(room.x0, room.x1 - 1);
        room.door = { x0: dx, x1: dx + 1, y0: r.side < 0 ? -1 : 3, y1: r.side < 0 ? -1 : 3 };
        rooms.push(room);
      });
      if (s.branch) {
        /* Side hallway, then a big room at its end */
        const side = s.list[0].side;
        const deep = Math.max(...s.list.map((r) => r.d));
        const b = s.branch, len = deep + 1;
        const de = R.int(5, 6), a = R.int(2, 4), c = R.int(2, 4);
        const ex0 = Math.max(1, b.x0 - a), ex1 = Math.min(L, b.x1 + c);
        if (side < 0) {
          halls.push({ x0: b.x0, x1: b.x1, y0: -1 - len, y1: -1 });
          rooms.push({ x0: ex0, x1: ex1, y0: -2 - len - de, y1: -3 - len, doorSide: "S", big: true,
            door: { x0: b.x0, x1: b.x1, y0: -2 - len, y1: -2 - len } });
        } else {
          halls.push({ x0: b.x0, x1: b.x1, y0: 3, y1: 3 + len });
          rooms.push({ x0: ex0, x1: ex1, y0: 5 + len, y1: 4 + len + de, doorSide: "N", big: true,
            door: { x0: b.x0, x1: b.x1, y0: 4 + len, y1: 4 + len } });
        }
      }
    });

    /* Move everything so the smallest corner is at (1, 1), and maybe mirror left-right */
    const minY = Math.min(...rooms.map((r) => r.y0), 0) - 1;
    const maxY = Math.max(...rooms.map((r) => r.y1), 2) + 1;
    const W = L + 2, H = maxY - minY + 1;
    const flip = R() < 0.5;
    const fix = (q) => {
      q.y0 -= minY; q.y1 -= minY;
      if (flip) { const a = W - 1 - q.x1, b = W - 1 - q.x0; q.x0 = a; q.x1 = b; }
    };
    rooms.forEach((r) => { fix(r); fix(r.door); });
    halls.forEach(fix);
    const hallY = -minY;            // top row of the main hallway
    const start = { x: flip ? W - 2 : 1, y: hallY + 1 };
    const entrance = { x: flip ? W - 1 : 0, y: hallY + 1, side: flip ? "E" : "W" };

    /* Carve the floor, then wrap every floor tile in walls */
    const tiles = new Uint8Array(W * H);
    const at = (x, y) => (x < 0 || y < 0 || x >= W || y >= H ? 0 : tiles[y * W + x]);
    const carve = (q) => { for (let y = q.y0; y <= q.y1; y++) for (let x = q.x0; x <= q.x1; x++) tiles[y * W + x] = 1; };
    halls.forEach(carve); rooms.forEach(carve); rooms.forEach((r) => carve(r.door));
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      if (tiles[y * W + x]) continue;
      let near = false;
      for (let j = -1; j <= 1 && !near; j++) for (let i = -1; i <= 1; i++) if (at(x + i, y + j) === 1) { near = true; break; }
      if (near) tiles[y * W + x] = 2;
    }

    /* Deal out room types. The front desk is the room closest to the entrance,
       the rehab gym gets the biggest room, and the rest are shuffled. */
    const area = (r) => (r.x1 - r.x0 + 1) * (r.y1 - r.y0 + 1);
    const distToStart = (r) => Math.abs((r.door.x0 + r.door.x1) / 2 - start.x) + Math.abs(r.door.y0 - start.y);
    const free = rooms.slice();
    const take = (r, type) => { r.type = type; free.splice(free.indexOf(r), 1); };
    take(free.slice().sort((a, b) => distToStart(a) - distToStart(b))[0], "checkin");
    if (plan !== "afternoon") take(free.slice().sort((a, b) => area(b) - area(a))[0], "rehab");
    R.shuffle(free);
    const rest = (plan === "afternoon" ? R.shuffle(DEPARTMENTS.slice()) : ["exam", "pharmacy", "lab"]).concat(R.shuffle(EXTRA_ROOMS.slice()));
    free.slice().forEach((r, i) => take(r, rest[i % rest.length]));
    rooms.forEach((r, i) => { r.id = i; r.patient = plan !== "afternoon" && PATIENT_ROOMS.includes(r.type); r.dept = DEPARTMENTS.includes(r.type); });

    /* Furniture along the walls. solid marks tiles the player cannot walk through. */
    const solid = new Uint8Array(W * H);
    for (let i = 0; i < W * H; i++) solid[i] = tiles[i] === 1 ? 0 : 1;
    const used = new Uint8Array(W * H);
    rooms.forEach((r) => {
      r.furniture = [];
      /* Keep the tiles just inside the door clear */
      const inY = r.doorSide === "S" ? r.y1 : r.y0;
      for (let x = r.door.x0 - 1; x <= r.door.x1 + 1; x++) for (let k = 0; k < 2; k++) {
        const y = r.doorSide === "S" ? inY - k : inY + k;
        if (x >= r.x0 && x <= r.x1) used[y * W + x] = 1;
      }
      const back = r.doorSide === "S" ? "N" : "S";
      const items = FURNITURE[r.type].slice();
      if (r.big) items.push(["bars", 3, 1], ["weights", 1, 1], ["shelf", 2, 1]);
      items.forEach(([kind, len, dep], n) => {
        for (let tryNo = 0; tryNo < 24; tryNo++) {
          const wall = n === 0 && tryNo < 8 ? back : R.pick([back, back, "W", "E"]);
          let q;
          if (wall === "N" || wall === "S") {
            if (r.x1 - r.x0 + 1 < len) continue;
            const x0 = R.int(r.x0, r.x1 - len + 1), y = wall === "N" ? r.y0 : r.y1;
            q = { x0, x1: x0 + len - 1, y0: y, y1: y };
          } else {
            if (r.y1 - r.y0 + 1 < len) continue;
            const y0 = R.int(r.y0, r.y1 - len + 1), x = wall === "W" ? r.x0 : r.x1;
            q = { x0: x, x1: x, y0, y1: y0 + len - 1 };
          }
          let ok = true;
          for (let y = q.y0; y <= q.y1 && ok; y++) for (let x = q.x0; x <= q.x1; x++) if (used[y * W + x]) { ok = false; break; }
          if (!ok) continue;
          for (let y = q.y0; y <= q.y1; y++) for (let x = q.x0; x <= q.x1; x++) { used[y * W + x] = 1; solid[y * W + x] = 1; }
          r.furniture.push(Object.assign({ kind, wall }, q));
          break;
        }
      });
      /* The patient waits on a free tile away from the walls and the door */
      if (r.patient) {
        const spots = [];
        for (let y = r.y0 + 1; y <= r.y1 - 1; y++) for (let x = r.x0 + 1; x <= r.x1 - 1; x++) if (!used[y * W + x]) spots.push({ x, y });
        const far = spots.filter((p) => Math.abs(p.y - inY) >= 2);
        r.spot = R.pick(far.length ? far : spots);
        if (r.spot) { used[r.spot.y * W + r.spot.x] = 1; solid[r.spot.y * W + r.spot.x] = 1; }
      }
    });

    return { seed, plan: plan || "morning", W, H, tiles, solid, rooms, halls, start, entrance, hallY };
  }

  /* Tiles the player can reach from the start (4 directions) */
  function reach(c) {
    const seen = new Uint8Array(c.W * c.H);
    const q = [c.start.y * c.W + c.start.x];
    seen[q[0]] = 1;
    while (q.length) {
      const i = q.pop(), x = i % c.W, y = (i - x) / c.W;
      [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(([dx, dy]) => {
        const nx = x + dx, ny = y + dy;
        if (nx < 0 || ny < 0 || nx >= c.W || ny >= c.H) return;
        const j = ny * c.W + nx;
        if (!seen[j] && !c.solid[j]) { seen[j] = 1; q.push(j); }
      });
    }
    return seen;
  }

  /* A clinic is good when all 5 patient rooms exist and each patient has a reachable tile beside them */
  function check(c) {
    const seen = reach(c);
    if (c.plan === "afternoon") {
      /* All 5 departments exist, and the player can walk in through each door */
      return DEPARTMENTS.every((type) => c.rooms.some((r) => r.type === type && seen[(r.doorSide === "S" ? r.y1 : r.y0) * c.W + r.door.x0]));
    }
    const need = PATIENT_ROOMS.every((type) => c.rooms.some((r) => r.type === type && r.spot));
    if (!need) return false;
    return c.rooms.filter((r) => r.patient).every((r) =>
      [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => seen[(r.spot.y + dy) * c.W + r.spot.x + dx]));
  }

  root.crGen = function (seed, plan) {
    for (let i = 0; i < 40; i++) {
      const c = build(seed + i * 7919, plan);
      if (check(c)) { c.seed = seed; return c; }
    }
    throw new Error("No clinic could be built");
  };
  root.crGen.check = check;
  root.crGen.rng = rng;
  root.crGen.PATIENT_ROOMS = PATIENT_ROOMS;
  root.crGen.DEPARTMENTS = DEPARTMENTS;
})();
