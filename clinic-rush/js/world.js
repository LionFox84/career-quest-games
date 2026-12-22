/* The 3D clinic: draws the floor plan from gen.js with three.js, moves the player,
   and tells the mission when the player reaches a patient.

   Built for school Chromebooks:
   - Every piece of furniture is drawn in 4 batches (boxes, cylinders, balls, cones), and the walls are one mesh.
   - No shadows, no image files, simple lighting.
   - The picture gets a little less sharp by itself if the device is slow.
   If 3D is not available, the same game runs on a flat map (see map.js). */
(function () {
  const { h } = KIT;
  const T = window.THREE;

  /* Room colors: floor tint and the strong "tag" color used on doors, signs, and the map */
  const ROOM = KIT.crRoom = {
    checkin: { floor: "#F6DFA4", tag: "#EDB84A", ink: "#3B2A20", mark: "circle" },
    exam: { floor: "#CBDDEB", tag: "#3F78BE", ink: "#FFFFFF", mark: "plus" },
    pharmacy: { floor: "#D2E4C2", tag: "#4C8C4A", ink: "#FFFFFF", mark: "square" },
    lab: { floor: "#DED1EC", tag: "#8262B5", ink: "#FFFFFF", mark: "diamond" },
    rehab: { floor: "#F5CFB2", tag: "#E59550", ink: "#3B2A20", mark: "triangle" },
    cardio: { floor: "#F4D0C8", tag: "#C9503F", ink: "#FFFFFF", mark: "heart" },
    derm: { floor: "#F5CFB2", tag: "#E59550", ink: "#3B2A20", mark: "triangle" },
    pulmo: { floor: "#C8E4E1", tag: "#2F8F92", ink: "#FFFFFF", mark: "plus" },
    neuro: { floor: "#DED1EC", tag: "#8262B5", ink: "#FFFFFF", mark: "diamond" },
    dent: { floor: "#D2E4C2", tag: "#4C8C4A", ink: "#FFFFFF", mark: "square" },
    other: { floor: "#E8DFD0", tag: "#A79C8C", ink: "#3B2A20" }
  };
  const roomStyle = KIT.crRoomStyle = (type) => ROOM[type] || ROOM.other;
  /* Each room with a patient has a shape as well as a color, so its floor line, door, sign, and map square can be
     told apart without seeing color. This is the outline of a shape about 2 units across, as an SVG path. */
  const MARKS = {
    circle: "M-1 0a1 1 0 1 0 2 0a1 1 0 1 0 -2 0Z",
    plus: "M-0.36 -1h0.72v0.64h0.64v0.72h-0.64v0.64h-0.72v-0.64h-0.64v-0.72h0.64Z",
    square: "M-0.85 -0.85h1.7v1.7h-1.7Z",
    diamond: "M0 -1.1L1.1 0L0 1.1L-1.1 0Z",
    triangle: "M0 -1L1.05 0.85L-1.05 0.85Z",
    heart: "M0 0.95C-1.5 -0.1 -1.05 -1.05 -0.5 -1.05C-0.2 -1.05 0 -0.8 0 -0.6C0 -0.8 0.2 -1.05 0.5 -1.05C1.05 -1.05 1.5 -0.1 0 0.95Z"
  };
  KIT.crMark = (type) => MARKS[(ROOM[type] || {}).mark] || null;
  /* The clinic's own colors: soft white walls with a teal rail, and a cool, pale hallway floor (2026-12-16) */
  const LOOK = KIT.crLook = { wall: "#FFFFFF", rail: "#6FBFB6", hall: "#EEF2EE", base: "#D5DDD9", glass: "#9AD0FF", mapWall: "#6E8F92" };
  const SKIN = ["#F1C27D", "#E0AC69", "#C68642", "#A0674B", "#8D5524"];
  const SHIRT = ["#D9604F", "#86BE6B", "#E59550", "#8E6FC0", "#2F8F92", "#E58FB0"];
  const PANTS = ["#6B5E57", "#4E6A8A", "#7A6248", "#58677A"];
  const HAIR = ["#1B1B1B", "#2B1B12", "#3E2723", "#6D4C41", "#8A8D91", "#1B1B1B", "#B5793C"];   // black, browns, gray, and light brown

  /* Soft clay colors: bright plastic colors are swapped for warm, gentle ones */
  const CLAY = { "#263238": "#4A3F3A", "#455A64": "#6B5E57", "#2D6CDF": "#4F86C6", "#90A4AE": "#B8AA9A", "#E3F2FD": "#F4EBDD", "#FFFFFF": "#FBF4E6",
    "#9AD0FF": "#9DD3D0", "#ECEFF1": "#F1E7D6", "#E5484D": "#D9604F", "#FFC83D": "#EDB84A", "#2E9E5B": "#5FA052", "#43C59E": "#86BE6B", "#8D6E63": "#A9794F",
    "#F28C28": "#E59550", "#E0761A": "#CF7C3C", "#7E57C2": "#8E6FC0", "#B0BEC5": "#CFC2B0", "#37474F": "#5B4E48", "#78909C": "#A39585", "#F6F3EA": "#F3E6D0" };

  /* Furniture. Each piece is drawn facing +z with its back to the wall, then turned to fit. */
  const TURN = { N: 0, S: Math.PI, W: Math.PI / 2, E: -Math.PI / 2 };
  const BOTTLE = ["#E5484D", "#FFC83D", "#2D6CDF", "#2E9E5B", "#F28C28", "#7E57C2"];
  let n = 0;
  const JARS = ["jar_a", "jar_b", "jar_c", "jar_d"], HALF = Math.PI / 2;
  /* p() adds a clay shape, m() adds a model. Sizes are in floor tiles. */
  const DRAW = {
    desk(p, m) { [-0.66, 0.66].forEach((x) => m("cabinet_m", 0.66, 0.8, 0.62, x, 0, -0.12)); p("box", 2.74, 0.09, 0.76, "#FFF8E7", 0, 0.83, -0.12); p("box", 0.5, 0.36, 0.08, "#263238", 0.5, 1.14, -0.2); p("box", 0.12, 0.16, 0.12, "#455A64", 0.5, 0.92, -0.2); m("books", 0.6, 0.6, 0.6, -0.55, 1.02, -0.15, 0.3); m("lamp", 0.4, 0.4, 0.4, -1.05, 0.87, -0.15); },
    /* Chair backs go against the wall, so the seats face into the room */
    chairs(p, m) { [-0.45, 0.45].forEach((x) => m("chair", 0.72, 0.68, 0.72, x, 0, -0.08)); },
    plant(p, m) { m(n++ % 2 ? "cactus_a" : "cactus_b", 0.95, 1.1, 0.95, 0, 0, 0, n); },
    bed(p, m) { m(n++ % 2 ? "bed" : "bed_b", 0.56, 0.62, 0.6, 0, 0, 0, HALF); },
    cabinet(p, m) { m("cabinet_s", 0.84, 1.28, 0.62, 0, 0, -0.1); if (!(KIT.crAidData || {}).defib) { p("box", 0.3, 0.1, 0.04, "#E5484D", 0.2, 1.0, 0.22); p("box", 0.1, 0.3, 0.04, "#E5484D", 0.2, 1.0, 0.22); } },
    scale(p) { p("box", 0.6, 0.1, 0.6, "#455A64", 0, 0.05, 0.05); p("box", 0.09, 1.25, 0.09, "#90A4AE", 0, 0.62, -0.22); p("box", 0.38, 0.18, 0.12, "#FFC83D", 0, 1.3, -0.2); },
    sink(p, m) { m("sink", 0.44, 0.46, 0.4, 0, 0, -0.05); },
    shelf(p, m) {
      p("box", 1.9, 1.5, 0.14, "#8D6E63", 0, 0.75, -0.4); m("cabinet_m", 0.94, 0.42, 0.5, 0, 0, -0.2);
      [0.62, 1.06].forEach((y) => { m("shelf", 0.94, 0.5, 0.9, 0, y, -0.36); [-0.66, -0.22, 0.22, 0.66].forEach((x) => m(JARS[n++ % 4], 0.5, 0.42, 0.5, x, y + 0.14, -0.12)); });
      [-0.5, 0.1, 0.6].forEach((x) => m(JARS[n++ % 4], 0.5, 0.42, 0.5, x, 0.42, -0.2));
    },
    counter(p, m) { m("counter", 0.95, 0.9, 0.31, 0, 0, -0.1); m("jar_a", 0.5, 0.45, 0.5, -0.6, 0.9, -0.1); m("jar_d", 0.5, 0.45, 0.5, -0.28, 0.9, -0.12); m("towel", 0.5, 0.45, 0.5, 0.55, 0.9, -0.1); p("box", 0.3, 0.2, 0.3, "#FFC83D", 0.12, 1.0, -0.08); },
    bench(p, m) { m("table", 0.92, 0.9, 0.34, 0, 0, -0.12); p("cyl", 0.3, 0.1, 0.3, "#455A64", -0.8, 0.95, -0.1); p("cyl", 0.12, 0.46, 0.12, "#455A64", -0.8, 1.17, -0.18); p("box", 0.14, 0.3, 0.14, "#263238", -0.8, 1.33, -0.08, 0);
      [0.1, 0.42, 0.74, 1.06].forEach((x, i) => m(JARS[i], 0.4, 0.4, 0.4, x, 0.9, -0.1)); },
    fridge(p, m) { m("fridge", 0.42, 0.6, 0.32, 0, 0, -0.08); },
    bars(p) { [-1.2, 1.2].forEach((x) => [-0.22, 0.22].forEach((z) => p("cyl", 0.1, 0.95, 0.1, "#90A4AE", x, 0.47, z))); [-0.22, 0.22].forEach((z) => p("box", 2.6, 0.09, 0.09, "#FFC83D", 0, 0.95, z)); p("box", 2.6, 0.05, 0.7, "#2D6CDF", 0, 0.02, 0); },
    weights(p) { p("box", 0.8, 0.5, 0.4, "#455A64", 0, 0.25, -0.15); [-0.22, 0.02, 0.26].forEach((x, i) => { p("cyl", 0.2, 0.14, 0.2, ["#E5484D", "#FFC83D", "#2D6CDF"][i], x, 0.6, -0.15); }); },
    ball(p) { p("ball", 0.7, 0.7, 0.7, BOTTLE[n++ % BOTTLE.length], 0, 0.35, 0); },
    bike(p) { p("box", 0.24, 0.5, 0.8, "#455A64", 0, 0.25, 0); p("cyl", 0.5, 0.12, 0.5, "#FFC83D", 0, 0.34, 0.2, 0); p("box", 0.3, 0.1, 0.26, "#263238", 0, 0.82, -0.2); p("box", 0.08, 0.4, 0.08, "#90A4AE", 0, 0.6, -0.2); p("box", 0.5, 0.08, 0.08, "#263238", 0, 1.0, 0.28); p("box", 0.08, 0.6, 0.08, "#90A4AE", 0, 0.7, 0.28); },
    boxes(p, m) { m("crate", 0.36, 0.6, 0.32, 0, 0, 0); m("crate", 0.26, 0.5, 0.24, 0.06, 0.48, 0.02, 0.4); },
    sofa(p, m) { m("couch", 0.6, 0.62, 0.56, 0, 0, -0.05); },
    /* Waiting area: a water cooler, and a fish tank that is open at the top so the fish show from above */
    cooler(p) { p("box", 0.5, 0.9, 0.44, "#FFFFFF", 0, 0.45, -0.12); p("cyl", 0.36, 0.5, 0.36, "#9AD0FF", 0, 1.13, -0.12); p("box", 0.14, 0.08, 0.1, "#2D6CDF", 0, 0.62, 0.13); },
    fishtank(p) { p("box", 1.74, 0.6, 0.62, "#8D6E63", 0, 0.3, -0.1); p("box", 1.7, 0.62, 0.58, "#B7DCE8", 0, 0.9, -0.1); p("box", 1.56, 0.06, 0.44, "#5FB4CF", 0, 1.2, -0.1);
      p("ball", 0.2, 0.1, 0.16, "#43C59E", -0.55, 1.22, -0.18); p("ball", 0.16, 0.1, 0.14, "#43C59E", 0.5, 1.22, -0.02); p("ball", 0.14, 0.08, 0.12, "#B0BEC5", 0.1, 1.22, -0.2); },
    machine(p) { p("box", 0.7, 1.5, 0.5, "#B0BEC5", 0, 0.75, -0.18); p("box", 0.3, 0.2, 0.7, "#78909C", 0, 1.34, 0.2); p("box", 0.44, 0.3, 0.06, "#263238", 0, 0.9, 0.09); }
  };
  /* Pieces outside the rooms, made the same way: the garden fountain, the ambulance (its nose points to -z), and the
     hand-cleaning station that hangs on a hallway wall (its front faces +z). The reference viewer shows them too. */
  const OUTDOOR = {
    fountain(p) { const STONE = "#DAD6CC", WATER = "#7EC4D6";
      p("cyl", 2.5, 0.5, 2.5, STONE, 0, 0.27, 0); p("cyl", 2.1, 0.1, 2.1, WATER, 0, 0.5, 0);
      p("cyl", 0.42, 1.0, 0.42, STONE, 0, 0.85, 0); p("cyl", 1.1, 0.22, 1.1, STONE, 0, 1.32, 0); p("cyl", 0.86, 0.08, 0.86, WATER, 0, 1.42, 0); p("ball", 0.3, 0.3, 0.3, "#BFE6EE", 0, 1.52, 0); },
    ambulance(p) { const RED = "#D9483F", WH = "#FBF7EE", DARK = "#4A4F57";
      p("box", 1.7, 1.45, 2.5, WH, 0, 1.0, 0.45); p("box", 1.62, 1.0, 1.1, WH, 0, 0.78, -1.3); p("box", 1.5, 0.5, 0.5, "#9AD0FF", 0, 1.08, -1.62);
      p("box", 1.74, 0.2, 2.52, RED, 0, 0.72, 0.45); p("box", 1.66, 0.2, 1.12, RED, 0, 0.72, -1.3);
      p("box", 0.5, 0.14, 0.3, RED, -0.4, 1.36, -1.25); p("box", 0.5, 0.14, 0.3, "#3F78BE", 0.4, 1.36, -1.25);
      p("box", 0.22, 0.06, 0.7, RED, 0, 1.74, 0.45); p("box", 0.7, 0.06, 0.22, RED, 0, 1.74, 0.45);
      [[-0.86, -1.25], [0.86, -1.25], [-0.86, 1.1], [0.86, 1.1]].forEach(([dx, dz]) => p("ball", 0.24, 0.6, 0.6, DARK, dx, 0.3, dz));
      p("box", 1.6, 0.14, 0.2, DARK, 0, 0.3, -1.86); p("box", 1.6, 0.14, 0.2, DARK, 0, 0.3, 1.72); },
    handClean(p) { p("box", 0.3, 0.4, 0.16, "#FFFFFF", 0, 0.98, 0); p("box", 0.2, 0.1, 0.14, LOOK.rail, 0, 0.74, 0.03); p("ball", 0.12, 0.12, 0.12, "#3F78BE", 0, 1.04, 0.08); }
  };
  /* Shared with Daily Job and Endless Shift (replay-cr.js) and the reference viewer, so every room is furnished by this same code.
     reset() starts the furniture choices over. */
  KIT.crRef = { DRAW, OUTDOOR, CLAY, TURN, reset() { n = 0; } };
  /* The colors walk-in patients are made from */
  KIT.crLooks = { SKIN, SHIRT, PANTS, HAIR };

  KIT.crWorld = function (clinic, opts) {
    const W = clinic.W, H = clinic.H;
    const patients = clinic.rooms.filter((r) => r.patient);
    const CAST = KIT.crPeopleNames ? KIT.crPeopleNames() : [];
    /* How each patient looks, shared by the 3D character and the picture beside the speech bubble */
    /* The character matches the patient's name: a name that is usually a girl's gets one of the women's heads, and a boy's name one of the men's (kk-people.js) */
    const modelFor = (k, name) => { const kind = (KIT.crNameKind || {})[name], list = (kind && KIT.crPeopleKinds ? KIT.crPeopleKinds[kind] : null) || CAST; return list.length ? list[(k * 3 + 1) % list.length] : null; };
    const lookFor = (k, name) => ({ shirt: SHIRT[k % SHIRT.length], skin: SKIN[(k * 3) % SKIN.length], hair: HAIR[k % HAIR.length], style: (k * 7 + 1) % 5, pants: PANTS[k % PANTS.length], model: modelFor(k, name) });
    /* Some patients use a wheelchair, crutch, cane, or glasses, like people in a real clinic */
    const HAS_GLASSES = {};
    const withAid = (look, k, type) => {
      const pick = type === "rehab" ? (k % 2 ? "crutch" : "wheelchair") : [null, "glasses", "wheelchair", null, "cane", "glasses", null][k % 7];
      look.aid = look.model && !(pick === "glasses" && HAS_GLASSES[look.model]) ? pick : null;
      return look;
    };
    patients.forEach((r, i) => { r.look = withAid(lookFor(clinic.seed + i, r.name), clinic.seed + i * 3, r.type); });
    const player = { x: clinic.start.x + 0.5, z: clinic.start.y + 0.5, face: clinic.entrance.side === "W" ? Math.PI / 2 : -Math.PI / 2, moving: false };
    let mode = "walk", focus = null, path = null, stuck = 0, raf = 0, last = 0, dead = false, clock = 0;
    const keys = {};
    const subs = [];
    /* Afternoon Shift: a patient ("guest") waits at the entrance, then follows the player's footsteps */
    const guests = [];
    let guest = null, trail = [], inRoom = null, beaconRoom = null, enterDone = null;

    /* ---------- Moving around (shared by the 3D view and the flat map) ---------- */
    const solidAt = (tx, ty) => tx < 0 || ty < 0 || tx >= W || ty >= H || clinic.solid[ty * W + tx] === 1;
    const RAD = 0.28;
    const blocked = (x, z) => solidAt(Math.floor(x - RAD), Math.floor(z - RAD)) || solidAt(Math.floor(x + RAD), Math.floor(z - RAD)) ||
      solidAt(Math.floor(x - RAD), Math.floor(z + RAD)) || solidAt(Math.floor(x + RAD), Math.floor(z + RAD));

    /* Shortest walk from the player to any of the goal tiles */
    function findPath(goals) {
      const sx = Math.floor(player.x), sy = Math.floor(player.z);
      const goal = new Set(goals.map((g) => g.y * W + g.x));
      const prev = new Int32Array(W * H).fill(-1);
      const q = [sy * W + sx];
      prev[q[0]] = q[0];
      let end = -1;
      for (let n = 0; n < q.length; n++) {
        const i = q[n];
        if (goal.has(i)) { end = i; break; }
        const x = i % W, y = (i - x) / W;
        [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(([dx, dy]) => {
          const j = (y + dy) * W + x + dx;
          if (!solidAt(x + dx, y + dy) && prev[j] < 0) { prev[j] = i; q.push(j); }
        });
      }
      if (end < 0) return null;
      const pts = [];
      for (let i = end; i !== prev[i]; i = prev[i]) pts.unshift({ x: (i % W) + 0.5, z: Math.floor(i / W) + 0.5 });
      /* Already on the goal square: still walk to its middle. Standing at its far edge is too far from a patient to
         count as arriving, so a second tap while walking left the player stopped just short for good (2026-12-13). */
      if (!pts.length) pts.push({ x: sx + 0.5, z: sy + 0.5 });
      /* Skip corners the player can walk straight past */
      const clear = (a, b) => {
        const d = Math.hypot(b.x - a.x, b.z - a.z), n = Math.ceil(d / 0.2);
        for (let k = 1; k < n; k++) if (blocked(a.x + (b.x - a.x) * k / n, a.z + (b.z - a.z) * k / n)) return false;
        return true;
      };
      const out = [];
      let from = { x: player.x, z: player.z }, k = 0;
      while (k < pts.length) {
        let far = k;
        for (let m = pts.length - 1; m > k; m--) if (clear(from, pts[m])) { far = m; break; }
        out.push(pts[far]); from = pts[far]; k = far + 1;
      }
      return out;
    }
    const beside = (room) => [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([dx, dy]) => ({ x: room.spot.x + dx, y: room.spot.y + dy })).filter((p) => !solidAt(p.x, p.y));
    function walkTo(wx, wz) {
      if (mode !== "walk") return false;
      const tx = Math.floor(wx), ty = Math.floor(wz);
      const room = patients.find((r) => !r.done && Math.abs(r.spot.x - tx) <= 1 && Math.abs(r.spot.y - ty) <= 1 && solidAt(tx, ty));
      let goals;
      if (room) goals = beside(room);
      else {
        goals = [];
        for (let rad = 0; rad <= 2 && !goals.length; rad++)
          for (let y = ty - rad; y <= ty + rad; y++) for (let x = tx - rad; x <= tx + rad; x++) if (!solidAt(x, y)) goals.push({ x, y });
      }
      path = goals.length ? findPath(goals) : null;
      stuck = 0;
      return !!path;
    }

    function step(dt) {
      clock += dt;
      player.moving = false;
      if (mode !== "walk" && mode !== "enter") return;
      /* "enter" is the short walk from a department's doorway to the middle of the room. The player cannot steer during it. */
      const entering = mode === "enter";
      let vx = entering ? 0 : (keys.right ? 1 : 0) - (keys.left ? 1 : 0), vz = entering ? 0 : (keys.down ? 1 : 0) - (keys.up ? 1 : 0);
      let reach = Infinity;   // how far it is to the next point of a tapped path
      if (vx || vz) path = null;
      else if (path && path.length) {
        const p = path[0], dx = p.x - player.x, dz = p.z - player.z, d = Math.hypot(dx, dz);
        if (d < 0.1) { path.shift(); if (!path.length) path = null; }
        else { vx = dx / d; vz = dz / d; reach = d; }
      }
      if (vx || vz) {
        /* Never step past the next point of the path. On a slow device one step is 0.22 long, and stepping past the
           point by more than 0.1 each time left the player stepping back and forth across it for good (2026-12-13). */
        const len = Math.hypot(vx, vz), sp = Math.min(4.4 * dt, reach);
        const ox = player.x, oz = player.z;
        const nx = player.x + (vx / len) * sp, nz = player.z + (vz / len) * sp;
        if (!blocked(nx, player.z)) player.x = nx;
        if (!blocked(player.x, nz)) player.z = nz;
        const moved = Math.hypot(player.x - ox, player.z - oz);
        player.moving = moved > sp * 0.2;
        if (player.moving) { player.face = Math.atan2(vx, vz); stuck = 0; }
        else if (path && (stuck += dt) > 0.4) path = null;
      }
      if (guest && guest.state === "follow") {
        const lastT = trail[trail.length - 1];
        if (!lastT || Math.hypot(lastT.x - player.x, lastT.z - player.z) > 0.15) trail.push({ x: player.x, z: player.z });
        guest.moving = false;
        if (trail.length > 1 && Math.hypot(guest.x - player.x, guest.z - player.z) > 1.05) {
          const p = trail[0], dx = p.x - guest.x, dz = p.z - guest.z, d = Math.hypot(dx, dz), sp = 4.6 * dt;
          if (d <= sp) { guest.x = p.x; guest.z = p.z; trail.shift(); }
          else { guest.x += (dx / d) * sp; guest.z += (dz / d) * sp; guest.face = Math.atan2(dx, dz); }
          guest.moving = true;
        }
        /* Walked into a department? Tell the mission once each time. */
        const tx = Math.floor(player.x), ty = Math.floor(player.z);
        const now = clinic.rooms.find((r) => r.dept && tx >= r.x0 && tx <= r.x1 && ty >= r.y0 && ty <= r.y1) || null;
        if (entering) {
          /* Both people have reached the middle of the room and stopped */
          if (!path && !guest.moving) { const done = enterDone; enterDone = null; api.hold(); if (done) done(); }
          return;
        }
        if (now !== inRoom) { inRoom = now; if (now && !now.done) { path = null; opts.onEnter(now); } }
      } else if (guest && guest.state === "wait" && Math.hypot(guest.x - player.x, guest.z - player.z) < 1.3) {
        mode = "task"; focus = { x: guest.x, z: guest.z }; path = null;
        player.face = Math.atan2(guest.x - player.x, guest.z - player.z);
        guest.face = Math.atan2(player.x - guest.x, player.z - guest.z);
        opts.onMeet(guest);
      }
      /* Reached a patient? */
      const room = patients.find((r) => !r.done && Math.hypot(r.spot.x + 0.5 - player.x, r.spot.y + 0.5 - player.z) < 1.3);
      if (room) {
        mode = "task"; focus = { x: room.spot.x + 0.5, z: room.spot.y + 0.5 }; path = null;
        player.face = Math.atan2(room.spot.x + 0.5 - player.x, room.spot.y + 0.5 - player.z);
        opts.onArrive(room);
      }
    }

    /* ---------- Keyboard ---------- */
    const KEYMAP = { ArrowUp: "up", ArrowDown: "down", ArrowLeft: "left", ArrowRight: "right", w: "up", s: "down", a: "left", d: "right", W: "up", S: "down", A: "left", D: "right" };
    const onKey = (e) => {
      const k = KEYMAP[e.key];
      if (!k || e.ctrlKey || e.metaKey || e.altKey) return;
      if (document.querySelector(".modal")) return;
      keys[k] = e.type === "keydown";
      if (mode === "walk" && e.key.startsWith("Arrow")) e.preventDefault();
    };
    const clearKeys = () => { for (const k in keys) keys[k] = false; };
    document.addEventListener("keydown", onKey);
    document.addEventListener("keyup", onKey);
    window.addEventListener("blur", clearKeys);

    /* ---------- 3D view ---------- */
    const el = h("div", { class: "cr-view" });
    let gl = null;
    try { if (T && !opts.flat) gl = make3D(); } catch (e) { gl = null; }
    if (!gl) el.classList.add("flat");

    function make3D() {
      const canvas = h("canvas", { class: "cr-canvas", "aria-label": opts.label || "" });
      const renderer = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: "low-power" });
      let ratio = Math.min(window.devicePixelRatio || 1, 1.5);
      renderer.setPixelRatio(ratio);
      const scene = new T.Scene();
      scene.background = new T.Color("#5E8A4E");
      const camera = new T.PerspectiveCamera(42, 1.5, 0.5, 120);
      scene.add(new T.HemisphereLight(0xfff1dc, 0xb98f6a, 0.64));
      const sun = new T.DirectionalLight(0xffe6c4, 0.42);
      sun.position.set(-7, 12, 6);
      scene.add(sun);
      const trash = [];
      const keep = (x) => { trash.push(x); return x; };

      /* Walls: every straight stretch of wall is one long, smooth piece, thinner than a floor square, so the clinic
         reads as a building and not as rows of blocks (Chris, 2026-12-16). runs holds each piece's footprint. */
      const WALL = 1.15, TH = 0.66, GAP = (1 - TH) / 2;
      const isGlass = (x, y) => x === clinic.entrance.x && Math.abs(y - clinic.entrance.y) <= 1;
      const isWall = (x, y) => x >= 0 && y >= 0 && x < W && y < H && clinic.tiles[y * W + x] === 2 && !isGlass(x, y);
      const runs = [];
      { const used = new Uint8Array(W * H);
        for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
          if (!isWall(x, y) || used[y * W + x] || !isWall(x + 1, y)) continue;
          let x1 = x; while (isWall(x1 + 1, y)) x1++;
          for (let i = x; i <= x1; i++) used[y * W + i] = 1;
          runs.push({ x0: x + GAP, x1: x1 + 1 - GAP, z0: y + GAP, z1: y + 1 - GAP });
        }
        for (let x = 0; x < W; x++) for (let y = 0; y < H; y++) {
          if (!isWall(x, y) || used[y * W + x]) continue;
          let y1 = y; while (isWall(x, y1 + 1) && !used[(y1 + 1) * W + x]) y1++;
          for (let i = y; i <= y1; i++) used[i * W + x] = 1;
          /* Reach into the wall it meets at each end, and stop flat against the glass of the entrance */
          runs.push({ x0: x + GAP, x1: x + 1 - GAP, z0: isWall(x, y - 1) ? y - 0.5 : isGlass(x, y - 1) ? y : y + GAP, z1: isWall(x, y1 + 1) ? y1 + 1.5 : isGlass(x, y1 + 1) ? y1 + 1 : y1 + 1 - GAP });
        }
      }

      /* Floor: one painted picture for the whole clinic, with soft shadows beside walls and
         furniture so everything looks like it is sitting in soft clay. Outside is grass. */
      const PX = 48, fc = document.createElement("canvas");
      fc.width = W * PX; fc.height = H * PX;
      const fg = fc.getContext("2d");
      const paint = (q, color) => { fg.fillStyle = color; fg.fillRect(q.x0 * PX, q.y0 * PX, (q.x1 - q.x0 + 1) * PX, (q.y1 - q.y0 + 1) * PX); };
      const stamp = (type, cx, cy, r, color) => { const d = KIT.crMark(type); if (!d) return; fg.save(); fg.translate(cx, cy); fg.scale(r, r); fg.fillStyle = color; fg.fill(new Path2D(d)); fg.restore(); };
      fg.fillStyle = LOOK.hall; fg.fillRect(0, 0, fc.width, fc.height);
      clinic.rooms.forEach((r) => { paint(r, roomStyle(r.type).floor); paint(r.door, roomStyle(r.type).tag); });
      paint({ x0: clinic.start.x, x1: clinic.start.x, y0: clinic.start.y - 1, y1: clinic.start.y + 1 }, "#EDB84A");
      let rs = (clinic.seed >>> 0) || 7;
      const rnd = () => { rs = (rs * 1664525 + 1013904223) >>> 0; return rs / 4294967296; };
      for (let i = 0; i < W * H * 5; i++) { fg.fillStyle = rnd() < 0.5 ? "rgba(255,255,255,.16)" : "rgba(70,90,100,.06)"; fg.beginPath(); fg.arc(rnd() * fc.width, rnd() * fc.height, 1.5 + rnd() * 3.3, 0, 7); fg.fill(); }
      fg.strokeStyle = "rgba(70,90,100,.07)"; fg.lineWidth = 2;
      for (let x = 1; x < W; x++) { fg.beginPath(); fg.moveTo(x * PX, 0); fg.lineTo(x * PX, fc.height); fg.stroke(); }
      for (let y = 1; y < H; y++) { fg.beginPath(); fg.moveTo(0, y * PX); fg.lineTo(fc.width, y * PX); fg.stroke(); }
      /* The shape of each room, in white, on its door */
      clinic.rooms.forEach((r) => stamp(r.type, (r.door.x0 + r.door.x1 + 1) / 2 * PX, (r.door.y0 + 0.5) * PX, PX * 0.3, "rgba(255,255,255,.92)"));

      /* Guide lines, like the colored lines on a real hospital floor: one line from the entrance to a room's door, in
         the room's color, with the room's shape along it. The line keeps to the middle of the hallway and turns as
         little as it can. Morning Shift shows a line for each room with a patient. Afternoon Shift shows none, because
         finding the department is part of the job there, until a student needs the star (Chris, 2026-12-16). */
      const inHall = (x, y) => clinic.halls.some((q) => x >= q.x0 && x <= q.x1 && y >= q.y0 && y <= q.y1);
      const route = (room) => {
        const DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1]], gx = room.door.x0, gy = room.door.y0, best = {}, open = [];
        const edge = (x, y) => DIRS.some(([a, b]) => !inHall(x + a, y + b));
        DIRS.forEach((d, i) => open.push({ x: clinic.start.x, y: clinic.start.y, d: i, c: 0, prev: null }));
        let end = null;
        while (open.length) {
          let k = 0; for (let i = 1; i < open.length; i++) if (open[i].c < open[k].c) k = i;
          const n = open.splice(k, 1)[0];
          if (n.x === gx && n.y === gy) { end = n; break; }
          DIRS.forEach((d, i) => {
            const x = n.x + d[0], y = n.y + d[1];
            if (!(inHall(x, y) || (x === gx && y === gy))) return;
            const c = n.c + 1 + (i !== n.d ? 4 : 0) + (edge(x, y) ? 0.6 : 0), key = x + "," + y + "," + i;
            if (best[key] !== undefined && best[key] <= c) return;
            best[key] = c; open.push({ x, y, d: i, c, prev: n });
          });
        }
        const pts = [];
        for (let n = end; n; n = n.prev) if (!pts.length || pts[0][0] !== n.x || pts[0][1] !== n.y) pts.unshift([n.x, n.y]);
        return pts;
      };
      const guideLine = (room, off, wide) => {
        const pts = route(room), st = roomStyle(room.type);
        if (pts.length < 2) return;
        const X = (q) => (q[0] + 0.5) * PX + off, Y = (q) => (q[1] + 0.5) * PX + off;
        fg.lineJoin = "round"; fg.lineCap = "round";
        [["rgba(255,255,255,.85)", wide + 5], [st.tag, wide]].forEach(([color, w]) => {
          fg.strokeStyle = color; fg.lineWidth = w; fg.beginPath();
          pts.forEach((q, j) => { j ? fg.lineTo(X(q), Y(q)) : fg.moveTo(X(q), Y(q)); });
          fg.stroke();
        });
        /* The room's shape every few squares, on a white dot */
        for (let j = 2; j < pts.length - 1; j += 4) {
          fg.fillStyle = "#FFFFFF"; fg.beginPath(); fg.arc(X(pts[j]), Y(pts[j]), wide * 1.9, 0, 7); fg.fill();
          stamp(room.type, X(pts[j]), Y(pts[j]), wide * 1.25, st.tag);
        }
      };
      { const lined = clinic.plan === "afternoon" ? [] : clinic.rooms.filter((r) => r.patient);
        lined.forEach((r, i) => guideLine(r, (i - (lined.length - 1) / 2) * 10, 6)); }

      fg.shadowColor = "rgba(40,60,70,.5)"; fg.shadowBlur = 22; fg.shadowOffsetX = 4; fg.shadowOffsetY = 7; fg.fillStyle = LOOK.base;
      /* Under and beside each wall: a pale base, with a soft shadow falling from it */
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (isWall(x, y)) { fg.shadowColor = "transparent"; fg.fillStyle = LOOK.hall; fg.fillRect(x * PX, y * PX, PX, PX); }
      fg.shadowColor = "rgba(40,60,70,.5)"; fg.fillStyle = LOOK.base;
      runs.forEach((q) => fg.fillRect(q.x0 * PX, q.z0 * PX, (q.x1 - q.x0) * PX, (q.z1 - q.z0) * PX));
      fg.shadowColor = "rgba(60,50,40,.42)"; fg.shadowBlur = 18; fg.shadowOffsetX = 3; fg.shadowOffsetY = 6;
      clinic.rooms.forEach((r) => r.furniture.forEach((f) => { fg.fillStyle = roomStyle(r.type).floor; fg.fillRect(f.x0 * PX + 7, f.y0 * PX + 7, (f.x1 - f.x0 + 1) * PX - 14, (f.y1 - f.y0 + 1) * PX - 14); }));
      fg.shadowColor = "transparent";
      fg.fillStyle = "#7FA863";
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (clinic.tiles[y * W + x] === 0) fg.fillRect(x * PX, y * PX, PX, PX);
      const floorTex = keep(new T.CanvasTexture(fc));
      const floorMesh = new T.Mesh(keep(new T.PlaneGeometry(W, H)), keep(new T.MeshLambertMaterial({ map: floorTex })));
      floorMesh.rotation.x = -Math.PI / 2; floorMesh.position.set(W / 2, 0, H / 2);
      scene.add(floorMesh);
      /* The Afternoon Shift's hint: one wide line to the department with the star. The plain floor is kept so the line can be taken away again. */
      let plainFloor = null, hinted = null;
      const hintLine = (room) => {
        if (room === hinted) return;
        if (!plainFloor) { plainFloor = document.createElement("canvas"); plainFloor.width = fc.width; plainFloor.height = fc.height; plainFloor.getContext("2d").drawImage(fc, 0, 0); }
        else fg.drawImage(plainFloor, 0, 0);
        hinted = room;
        if (room) guideLine(room, 0, 9);
        floorTex.needsUpdate = true;
      };
      const grass = new T.Mesh(keep(new T.PlaneGeometry(W + 120, H + 120)), keep(new T.MeshLambertMaterial({ color: "#7FA863" })));
      grass.rotation.x = -Math.PI / 2; grass.position.set(W / 2, -0.03, H / 2);
      scene.add(grass);

      /* Everything that never moves is collected into 4 batches */
      const batch = { box: [], cyl: [], ball: [], cone: [] };
      const M = new T.Matrix4(), Q = new T.Quaternion(), UP = new T.Vector3(0, 1, 0);
      const adder = (base) => (shape, sx, sy, sz, color, x, y, z, ry) => {
        const m = new T.Matrix4().compose(new T.Vector3(x, y, z), Q.clone().setFromAxisAngle(UP, ry || 0), new T.Vector3(sx, sy, sz));
        batch[shape].push({ m: base ? new T.Matrix4().multiplyMatrices(base, m) : m, color: CLAY[color] || color });
      };
      const put = adder(null);
      /* Furniture models from the KayKit asset packs (see models.js). Every copy is merged into one mesh. */
      const MD = KIT.crModelData || {}, mparts = [], mcache = {};
      const unpack = (b64, Type) => { const str = atob(b64), u = new Uint8Array(str.length); for (let i = 0; i < str.length; i++) u[i] = str.charCodeAt(i); return new Type(u.buffer); };
      const getModel = (name) => mcache[name] || (MD[name] ? (mcache[name] = { d: MD[name], p: unpack(MD[name].p, Uint16Array), n: unpack(MD[name].n, Int8Array), c: unpack(MD[name].c, Uint8Array), i: unpack(MD[name].i, Uint16Array) }) : null);
      const madder = (base) => (name, sx, sy, sz, x, y, z, ry) => {
        if (!getModel(name)) return;
        const m = new T.Matrix4().compose(new T.Vector3(x, y, z), new T.Quaternion().setFromAxisAngle(UP, ry || 0), new T.Vector3(sx, sy, sz));
        mparts.push({ name, m: base ? new T.Matrix4().multiplyMatrices(base, m) : m });
      };
      const mput = madder(null);

      /* The walls and door frames, joined into one mesh further down. Each piece: [width, height, depth, color, x, y, z, corner radius] */
      const solids = [];
      runs.forEach((q) => {
        const w = q.x1 - q.x0, d = q.z1 - q.z0, cx = (q.x0 + q.x1) / 2, cz = (q.z0 + q.z1) / 2;
        solids.push([w, WALL, d, LOOK.wall, cx, WALL / 2, cz, 0.09], [w + 0.07, 0.15, d + 0.07, LOOK.rail, cx, 0.7, cz, 0.05]);
      });
      /* A frame in the room's color on each side of its door */
      clinic.rooms.forEach((r) => [r.door.x0 - GAP + 0.04, r.door.x1 + 1 + GAP - 0.04].forEach((x) =>
        solids.push([0.3, WALL + 0.18, TH + 0.16, roomStyle(r.type).tag, x, (WALL + 0.18) / 2, r.door.y0 + 0.5, 0.07])));
      /* The entrance: a teal canopy reaching out over the path, with a white sign and a red cross on top */
      const OUT = clinic.entrance.x < W / 2 ? -1 : 1, EX = clinic.entrance.x + 0.5, EZ = clinic.entrance.y + 0.5;
      solids.push([1.5, 0.2, 3.5, LOOK.rail, EX + OUT * 0.45, 1.62, EZ, 0.08], [0.9, 0.75, 0.9, "#FBF7EE", EX + OUT * 0.5, 2.05, EZ, 0.12],
        [0.2, 0.52, 0.94, "#D9483F", EX + OUT * 0.5, 2.05, EZ, 0.04], [0.56, 0.2, 0.94, "#D9483F", EX + OUT * 0.5, 2.05, EZ, 0.04], [0.56, 0.52, 0.2, "#D9483F", EX + OUT * 0.5, 2.24, EZ, 0.04]);

      n = 0;   // every clinic starts its furniture choices (bed A or B, which jar) from the same place
      const defibs = [], tanks = [];
      clinic.rooms.forEach((r) => r.furniture.forEach((f) => {
        const base = new T.Matrix4().compose(new T.Vector3((f.x0 + f.x1 + 1) / 2, 0, (f.y0 + f.y1 + 1) / 2), new T.Quaternion().setFromAxisAngle(UP, TURN[f.wall]), new T.Vector3(1, 1, 1));
        DRAW[f.kind](adder(base), madder(base));
        if (f.kind === "cabinet") defibs.push(base);
        if (f.kind === "fishtank") tanks.push(base);
      }));
      /* A little garden around the clinic: puffy trees, bushes, and flowers */
      /* Outside the entrance (Chris, 2026-12-16): a walkway from the door to a round garden with a fountain and benches,
         and an ambulance parked beside the building. PLAZA and AMB are where they are, and nothing is planted on them. */
      const PLAZA = { x: EX + OUT * 7.4, z: EZ, r: 3.3 }, AMB = { x: EX + OUT * 3.3, z: EZ - 4.7 };
      const kept = (x, z) => Math.hypot(x - PLAZA.x, z - PLAZA.z) < PLAZA.r + 1.5 || (Math.abs(x - AMB.x) < 2.3 && Math.abs(z - AMB.z) < 2.9);
      const outside = (x, z) => (x < -0.6 || z < -0.6 || x > W + 0.6 || z > H + 0.6) && !kept(x, z);
      const planted = [];
      for (let i = 0; i < 70; i++) {
        const x = -7 + rnd() * (W + 14), z = -6 + rnd() * (H + 12);
        if (!outside(x, z) || (Math.abs(z - clinic.entrance.y - 0.5) < 2.2 && (x < 0 || x > W))) continue;
        planted.push([x, z]);
        const k = rnd();
        if (k < 0.45) { const s = 0.9 + rnd() * 0.5; put("cyl", 0.4 * s, 0.9 * s, 0.4 * s, "#9A6B43", x, 0.45 * s, z); put("box", 1.5 * s, 1.1 * s, 1.5 * s, "#4F8F45", x, 1.25 * s, z, rnd()); put("box", 1.15 * s, 0.8 * s, 1.15 * s, "#6BA656", x, 1.95 * s, z, rnd()); }
        else if (k < 0.7) { mput("bush", 5, 3.4, 5, x, 0, z, rnd() * 6); mput("bush", 3.6, 2.4, 3.6, x + 0.7, 0, z + 0.3, rnd() * 6); }
        else { const c = ["#FBF4E6", "#F4B8C6", "#F6D365"][Math.floor(rnd() * 3)]; for (let a = 0; a < 5; a++) put("ball", 0.2, 0.1, 0.2, c, x + Math.cos(a * 1.257) * 0.17, 0.08, z + Math.sin(a * 1.257) * 0.17); put("ball", 0.16, 0.14, 0.16, "#EDB84A", x, 0.1, z); }
      }
      /* More garden further out, so the grass is not bare when the camera is near an edge of the clinic or the screen
         is tall. It has its own random numbers, so the clinic and the garden above stay exactly as they were.
         Mostly bushes, which cost few triangles. A clay tree costs about 400 and a flower about 280, so there are fewer of those. */
      { let gs = ((clinic.seed >>> 0) || 7) ^ 0x5bd1e995;
        const gr = () => { gs = (gs * 1664525 + 1013904223) >>> 0; return gs / 4294967296; };
        for (let i = 0; i < 340; i++) {
          const x = -17 + gr() * (W + 34), z = -16 + gr() * (H + 27), k = gr(), s = 0.9 + gr() * 0.6, turn = gr();
          if (!outside(x, z) || (Math.abs(z - clinic.entrance.y - 0.5) < 2.4 && (x < 0 || x > W))) continue;
          const rad = k < 0.3 ? 1.2 : k < 0.72 ? 0.9 : 0.5;
          if (planted.some((q) => Math.hypot(q[0] - x, q[1] - z) < rad + (q[2] || 0.8))) continue;
          planted.push([x, z, rad]);
          if (k < 0.3) { put("cyl", 0.4 * s, 0.9 * s, 0.4 * s, "#9A6B43", x, 0.45 * s, z); put("box", 1.5 * s, 1.1 * s, 1.5 * s, k < 0.15 ? "#4F8F45" : "#5A9A4C", x, 1.25 * s, z, turn); put("box", 1.15 * s, 0.8 * s, 1.15 * s, "#6BA656", x, 1.95 * s, z, turn * 2); }
          else if (k < 0.72) { mput("bush", 5 * s, 3.4 * s, 5 * s, x, 0, z, turn * 6); mput("bush", 3.6, 2.4, 3.6, x + 0.7, 0, z + 0.3, turn * 9); }
          else { const c = ["#FBF4E6", "#F4B8C6", "#F6D365"][i % 3]; for (let f = 0; f < 3; f++) { const fx = x + Math.cos(f * 2.1 + turn) * 0.5 * f, fz = z + Math.sin(f * 2.1 + turn) * 0.5 * f; put("ball", 0.5, 0.1, 0.5, c, fx, 0.07, fz); put("ball", 0.17, 0.14, 0.17, "#EDB84A", fx, 0.11, fz); } }
        }
      }
      /* The walkway: paving from the door to the garden, then stepping stones leading on */
      { const PAVE = "#E6DAC3", EDGE = "#CFC3AC";
        put("box", 5.2, 0.08, 2.5, EDGE, EX + OUT * 3.1, -0.01, EZ); put("box", 5.2, 0.1, 2.2, PAVE, EX + OUT * 3.1, 0, EZ);
        put("cyl", PLAZA.r * 2 + 0.3, 0.08, PLAZA.r * 2 + 0.3, EDGE, PLAZA.x, -0.01, PLAZA.z); put("cyl", PLAZA.r * 2, 0.1, PLAZA.r * 2, PAVE, PLAZA.x, 0, PLAZA.z);
        for (let i = 1; i <= 4; i++) put("cyl", 1.1, 0.08, 0.9, "#E3D2B4", PLAZA.x + OUT * (PLAZA.r + i * 1.5 - 0.2), 0, EZ + (i % 2 ? 0.25 : -0.25), i);
        OUTDOOR.fountain(adder(new T.Matrix4().makeTranslation(PLAZA.x, 0, PLAZA.z)));
        /* Benches around it, facing the water, with a flower bed between each pair. The side toward the door stays open. */
        const away = OUT > 0 ? Math.PI / 2 : -Math.PI / 2;
        [0, Math.PI, away].forEach((a) => mput("parkbench", 4.4, 4.4, 4.4, PLAZA.x + Math.sin(a) * 2.45, 0, PLAZA.z + Math.cos(a) * 2.45, a + Math.PI));
        [0.25, 0.75, 1.25, 1.75].forEach((q, i) => {
          const bx = PLAZA.x + Math.sin(q * Math.PI) * 2.55, bz = PLAZA.z + Math.cos(q * Math.PI) * 2.55;
          put("cyl", 1.15, 0.26, 1.15, "#B9825A", bx, 0.14, bz); put("cyl", 0.98, 0.1, 0.98, "#6B4A36", bx, 0.25, bz);
          for (let f = 0; f < 5; f++) { const fx = bx + Math.cos(f * 1.257 + i) * 0.27, fz = bz + Math.sin(f * 1.257 + i) * 0.27; put("ball", 0.3, 0.22, 0.3, ["#F4B8C6", "#F6D365", "#FBF4E6", "#E58FB0"][(f + i) % 4], fx, 0.38, fz); }
          put("ball", 0.34, 0.3, 0.34, "#5FA052", bx, 0.36, bz);
        });
        /* The ambulance, on its own parking pad */
        put("box", 3.6, 0.08, 5.0, "#C4C8C6", AMB.x, -0.01, AMB.z);
        [-1.5, 1.5].forEach((dx) => put("box", 0.12, 0.09, 4.4, "#FBF7EE", AMB.x + dx, 0, AMB.z));
        OUTDOOR.ambulance(adder(new T.Matrix4().makeTranslation(AMB.x, 0, AMB.z)));
      }
      /* A hand-cleaning station on the hallway wall beside each room that sees patients */
      clinic.rooms.filter((r) => r.patient || r.dept).forEach((r) => {
        const y = r.door.y0, x = isWall(r.door.x1 + 2, y) ? r.door.x1 + 1.75 : r.door.x0 - 0.75, face = r.doorSide === "S" ? 1 : -1, z = y + 0.5 + face * (TH / 2 + 0.07);
        OUTDOOR.handClean(adder(new T.Matrix4().compose(new T.Vector3(x, 0, z), new T.Quaternion().setFromAxisAngle(UP, face > 0 ? 0 : Math.PI), new T.Vector3(1, 1, 1))));
      });

      /* Clay shapes: every box and cylinder has soft, rounded edges */
      const softBox = () => {
        const R = 0.14, IN = 0.5 - R, geo = new T.BoxGeometry(1, 1, 1, 3, 3, 3), P = geo.attributes.position, N = geo.attributes.normal, v = new T.Vector3(), c = new T.Vector3();
        const snap = (a) => Math.abs(Math.abs(a) - 1 / 6) < 0.01 ? Math.sign(a) * IN : a;
        const cl = (a) => Math.max(-IN, Math.min(IN, a));
        for (let i = 0; i < P.count; i++) {
          v.set(snap(P.getX(i)), snap(P.getY(i)), snap(P.getZ(i)));
          c.set(cl(v.x), cl(v.y), cl(v.z));
          v.sub(c).normalize();
          N.setXYZ(i, v.x, v.y, v.z);
          P.setXYZ(i, c.x + v.x * R, c.y + v.y * R, c.z + v.z * R);
        }
        return geo;
      };
      const softCyl = () => {
        const pts = [new T.Vector2(0, -0.5)], R = 0.12;
        for (let a = 0; a <= 3; a++) { const t = (a / 3) * Math.PI / 2; pts.push(new T.Vector2(0.5 - R + Math.sin(t) * R, -0.5 + R - Math.cos(t) * R)); }
        for (let a = 0; a <= 3; a++) { const t = (a / 3) * Math.PI / 2; pts.push(new T.Vector2(0.5 - R + Math.cos(t) * R, 0.5 - R + Math.sin(t) * R)); }
        pts.push(new T.Vector2(0, 0.5));
        return new T.LatheGeometry(pts, 12);
      };
      const GEO = { box: softBox(), cyl: softCyl(), ball: new T.SphereGeometry(0.5, 14, 10), cone: new T.ConeGeometry(0.5, 1, 8) };
      /* The walls and door frames: boxes with gently rounded edges, joined into one mesh */
      { const rbox = (w, hgt, d, r) => {
          const geo = new T.BoxGeometry(w, hgt, d, 3, 3, 3), P = geo.attributes.position, N = geo.attributes.normal, half = [w / 2, hgt / 2, d / 2], a = [0, 0, 0], c = [0, 0, 0];
          for (let i = 0; i < P.count; i++) {
            a[0] = P.getX(i); a[1] = P.getY(i); a[2] = P.getZ(i);
            for (let k = 0; k < 3; k++) { const inn = half[k] - r; if (Math.abs(Math.abs(a[k]) - half[k] / 3) < 1e-4) a[k] = Math.sign(a[k]) * inn; c[k] = Math.max(-inn, Math.min(inn, a[k])); }
            const len = Math.hypot(a[0] - c[0], a[1] - c[1], a[2] - c[2]) || 1, nx = (a[0] - c[0]) / len, ny = (a[1] - c[1]) / len, nz = (a[2] - c[2]) / len;
            N.setXYZ(i, nx, ny, nz); P.setXYZ(i, c[0] + nx * r, c[1] + ny * r, c[2] + nz * r);
          }
          return geo;
        };
        const per = 96, P = new Float32Array(solids.length * per * 3), N = new Float32Array(P.length), C = new Float32Array(P.length), I = [], cc = new T.Color();
        solids.forEach(([w, hgt, d, color, x, y, z, r], k) => {
          const g = rbox(w, hgt, d, r), gp = g.attributes.position.array, gn = g.attributes.normal.array, o = k * per * 3;
          cc.set(color);
          for (let j = 0; j < per; j++) { P[o + j * 3] = gp[j * 3] + x; P[o + j * 3 + 1] = gp[j * 3 + 1] + y; P[o + j * 3 + 2] = gp[j * 3 + 2] + z; C[o + j * 3] = cc.r; C[o + j * 3 + 1] = cc.g; C[o + j * 3 + 2] = cc.b; }
          N.set(gn, o);
          for (let j = 0; j < g.index.count; j++) I.push(g.index.getX(j) + k * per);
          g.dispose();
        });
        const wg = keep(new T.BufferGeometry());
        wg.setAttribute("position", new T.BufferAttribute(P, 3)); wg.setAttribute("normal", new T.BufferAttribute(N, 3)); wg.setAttribute("color", new T.BufferAttribute(C, 3));
        wg.setIndex(new T.BufferAttribute(new Uint32Array(I), 1));
        /* A little light of their own keeps the walls a clean white under the warm lamps */
        scene.add(new T.Mesh(wg, keep(new T.MeshLambertMaterial({ vertexColors: true, emissive: 0x2c3438 }))));
      }
      const white = keep(new T.MeshLambertMaterial({ color: 0xffffff }));
      const col = new T.Color();
      Object.keys(batch).forEach((k) => {
        keep(GEO[k]);
        if (!batch[k].length) return;
        const im = new T.InstancedMesh(GEO[k], white, batch[k].length);
        batch[k].forEach((b, i) => { im.setMatrixAt(i, b.m); im.setColorAt(i, col.set(b.color)); });
        im.instanceMatrix.needsUpdate = true;
        if (im.instanceColor) im.instanceColor.needsUpdate = true;
        scene.add(im);
      });

      if (mparts.length) {
        let nv = 0, ni = 0;
        mparts.forEach((q) => { const g = getModel(q.name); nv += g.p.length / 3; ni += g.i.length; });
        const P = new Float32Array(nv * 3), N = new Float32Array(nv * 3), C = new Float32Array(nv * 3), I = new Uint32Array(ni);
        const v = new T.Vector3(), nm = new T.Matrix3();
        let vo = 0, io = 0;
        mparts.forEach((q) => {
          const g = getModel(q.name), d = g.d, k = d.span / 65535, cnt = g.p.length / 3;
          nm.getNormalMatrix(q.m);
          for (let j = 0; j < cnt; j++) {
            const o = (vo + j) * 3;
            v.set(g.p[j * 3] * k + d.min[0], g.p[j * 3 + 1] * k + d.min[1], g.p[j * 3 + 2] * k + d.min[2]).applyMatrix4(q.m);
            P[o] = v.x; P[o + 1] = v.y; P[o + 2] = v.z;
            v.set(g.n[j * 3], g.n[j * 3 + 1], g.n[j * 3 + 2]).applyMatrix3(nm).normalize();
            N[o] = v.x; N[o + 1] = v.y; N[o + 2] = v.z;
            C[o] = g.c[j * 3] / 255; C[o + 1] = g.c[j * 3 + 1] / 255; C[o + 2] = g.c[j * 3 + 2] / 255;
          }
          for (let j = 0; j < g.i.length; j++) I[io++] = g.i[j] + vo;
          vo += cnt;
        });
        const mg = keep(new T.BufferGeometry());
        mg.setAttribute("position", new T.BufferAttribute(P, 3)); mg.setAttribute("normal", new T.BufferAttribute(N, 3)); mg.setAttribute("color", new T.BufferAttribute(C, 3));
        mg.setIndex(new T.BufferAttribute(I, 1));
        scene.add(new T.Mesh(mg, keep(new T.MeshLambertMaterial({ vertexColors: true }))));
      }

      /* Signs and markers are small pictures that always face the camera */
      function sprite(draw, w, hgt, sx, sy) {
        const c = document.createElement("canvas");
        c.width = w; c.height = hgt;
        draw(c.getContext("2d"));
        const tex = keep(new T.CanvasTexture(c));
        const sp = new T.Sprite(keep(new T.SpriteMaterial({ map: tex, depthTest: false })));
        keep(sp.geometry);        // every sprite in three.js shares one shape, which holds on to this scene until it is disposed of
        sp.scale.set(sx, sy, 1);
        sp.renderOrder = 5;
        return sp;
      }
      const pill = (g, w, hgt, fill, stroke) => { const r = hgt / 2 - 4; g.beginPath(); g.moveTo(4 + r, 4); g.arcTo(w - 4, 4, w - 4, hgt - 4, r); g.arcTo(w - 4, hgt - 4, 4, hgt - 4, r); g.arcTo(4, hgt - 4, 4, 4, r); g.arcTo(4, 4, w - 4, 4, r); g.closePath(); g.fillStyle = fill; g.fill(); g.lineWidth = 6; g.strokeStyle = stroke; g.stroke(); };
      const signs = [];
      clinic.rooms.forEach((r) => {
        const st = roomStyle(r.type), name = opts.roomName(r);
        const mark = KIT.crMark(r.type), wpx = Math.max(150, name.length * 23 + 50) + (mark ? 44 : 0);
        const sp = sprite((g) => {
          pill(g, wpx, 64, st.tag, "#3B2A20");
          g.font = "900 34px Nunito, Roboto, 'Segoe UI', system-ui, sans-serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillStyle = st.ink;
          g.fillText(name, wpx / 2 + (mark ? 20 : 0), 34);
          if (mark) { g.translate(46, 32); g.scale(14, 14); g.fill(new Path2D(mark)); }
        }, wpx, 64, wpx / 64 * 0.62, 0.62);
        sp.position.set((r.door.x0 + r.door.x1 + 1) / 2, 2.05, r.door.y0 + 0.5);
        scene.add(sp);
        signs.push(sp);
      });
      const bang = (fill, mark, ink) => sprite((g) => {
        g.beginPath(); g.arc(48, 44, 38, 0, 7); g.fillStyle = fill; g.fill(); g.lineWidth = 7; g.strokeStyle = "#1F2A44"; g.stroke();
        g.beginPath(); g.moveTo(34, 76); g.lineTo(48, 100); g.lineTo(62, 76); g.closePath(); g.fillStyle = "#1F2A44"; g.fill();
        g.font = "900 54px Nunito, Roboto, system-ui, sans-serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillStyle = ink; g.fillText(mark, 48, 47);
      }, 96, 104, 0.9, 0.98);

      /* People, in a chunky toy style: a big rounded-block head, a short body, mitten hands, and
         sturdy shoes. Each person is only 5 meshes (body, 2 arms, 2 legs) so they are cheap to draw. */
      const blockGeo = (() => {
        /* A sphere pushed out toward a cube: the "rounded block" used for heads and hair */
        const geo = new T.SphereGeometry(0.5, 16, 12), P = geo.attributes.position, N = geo.attributes.normal, v = new T.Vector3();
        for (let i = 0; i < P.count; i++) {
          v.fromBufferAttribute(P, i).normalize();
          const k = 0.5 / Math.pow(Math.pow(Math.abs(v.x), 4) + Math.pow(Math.abs(v.y), 4) + Math.pow(Math.abs(v.z), 4), 0.25);
          P.setXYZ(i, v.x * k, v.y * k, v.z * k);
          v.set(Math.pow(v.x, 3), Math.pow(v.y, 3), Math.pow(v.z, 3)).normalize();
          N.setXYZ(i, v.x, v.y, v.z);
        }
        return keep(geo);
      })();
      const clayMat = keep(new T.MeshLambertMaterial({ vertexColors: true }));
      /* A red defibrillator kit sits on top of each cabinet */
      defibs.forEach((base) => {
        const m = KIT.crAid ? KIT.crAid(T, "defib", clayMat, keep) : null;
        if (!m) return;
        const holder = new T.Group();
        holder.applyMatrix4(base); m.position.set(0, 1.28, -0.08); m.scale.setScalar(0.85); holder.add(m); scene.add(holder);
      });
      /* Join colored shapes into one mesh. Each part: [shape, color, sx, sy, sz, x, y, z, tilt] */
      const SHAPES = { box: GEO.box, cyl: GEO.cyl, ball: GEO.ball, block: blockGeo };
      function join(parts) {
        let nv = 0, ni = 0;
        parts.forEach((q) => { const g = SHAPES[q[0]]; nv += g.attributes.position.count; ni += g.index.count; });
        const P = new Float32Array(nv * 3), N = new Float32Array(nv * 3), C = new Float32Array(nv * 3), I = new Uint16Array(ni);
        const v = new T.Vector3(), m = new T.Matrix4(), nm = new T.Matrix3(), c = new T.Color(), e = new T.Euler(), qq = new T.Quaternion();
        let vo = 0, io = 0;
        parts.forEach(([shape, color, sx, sy, sz, x, y, z, tilt]) => {
          const g = SHAPES[shape], gp = g.attributes.position, gn = g.attributes.normal, gi = g.index;
          m.compose(v.set(x, y, z).clone(), qq.setFromEuler(e.set(tilt || 0, 0, 0)), new T.Vector3(sx, sy, sz));
          nm.getNormalMatrix(m); c.set(color);
          for (let j = 0; j < gp.count; j++) {
            const o = (vo + j) * 3;
            v.fromBufferAttribute(gp, j).applyMatrix4(m); P[o] = v.x; P[o + 1] = v.y; P[o + 2] = v.z;
            v.fromBufferAttribute(gn, j).applyMatrix3(nm).normalize(); N[o] = v.x; N[o + 1] = v.y; N[o + 2] = v.z;
            C[o] = c.r; C[o + 1] = c.g; C[o + 2] = c.b;
          }
          for (let j = 0; j < gi.count; j++) I[io++] = gi.getX(j) + vo;
          vo += gp.count;
        });
        const geo = keep(new T.BufferGeometry());
        geo.setAttribute("position", new T.BufferAttribute(P, 3)); geo.setAttribute("normal", new T.BufferAttribute(N, 3)); geo.setAttribute("color", new T.BufferAttribute(C, 3));
        geo.setIndex(new T.BufferAttribute(I, 1));
        return new T.Mesh(geo, clayMat);
      }
      const shadowGeo = keep(new T.CircleGeometry(0.44, 16)), shadowMat = keep(new T.MeshBasicMaterial({ color: 0x5a3214, transparent: true, opacity: 0.26 }));
      const EYE = "#2E211B", SHOE = "#4A3F3A";
      /* Hair styles: short, bob, bun, two puffs, long */
      const hairParts = (style, c) => {
        const cap = ["block", c, 0.8, 0.44, 0.72, 0, 1.36, -0.05], bob = ["block", c, 0.82, 0.62, 0.72, 0, 1.27, -0.07];
        if (style === 1) return [bob];
        if (style === 2) return [cap, ["ball", c, 0.34, 0.32, 0.34, 0, 1.6, -0.14]];
        if (style === 3) return [cap, ["ball", c, 0.34, 0.34, 0.34, -0.4, 1.42, -0.08], ["ball", c, 0.34, 0.34, 0.34, 0.4, 1.42, -0.08]];
        if (style === 4) return [bob, ["block", c, 0.78, 0.6, 0.3, 0, 0.98, -0.24]];
        return [cap];
      };
      const ME = { shirt: "#3F78BE", pants: "#2B5A99", skin: "#C68642", hair: "#2B1B12", style: 0, shoes: "#FFC83D", badge: true, model: CAST.length ? CAST[0] : null };
      const finish = (rig, o) => {
        const g = new T.Group(), sh = new T.Mesh(shadowGeo, shadowMat);
        sh.rotation.x = -Math.PI / 2; sh.position.y = 0.02;
        g.add(rig.body, sh);
        if (rig.chair) g.add(rig.chair);
        g.scale.setScalar(o.size || 1);
        scene.add(g);
        return { g, body: rig.body, legs: rig.legs, arms: rig.arms, seated: !!rig.seated, calm: !!rig.calm, baseY: rig.baseY || 0, tick: rig.tick || null };
      };
      function person(o) {
        /* The shared KayKit characters (kk-people.js) when they are loaded, or the simple clay person if not */
        if (o.model && KIT.crPersonRig) { const rig = KIT.crPersonRig(T, o.model, o, clayMat, keep); if (o.aid) KIT.crAddAid(T, rig, o.aid, clayMat, keep); return finish(rig, o); }
        const g = new T.Group(), body = new T.Group();
        const shoe = o.shoes || SHOE;
        const main = [
          ["box", o.shirt, 0.58, 0.52, 0.42, 0, 0.6, 0],
          ["ball", o.skin, 0.2, 0.12, 0.08, 0, 0.82, 0.17],
          ["block", o.skin, 0.74, 0.66, 0.66, 0, 1.17, 0],
          ["ball", EYE, 0.11, 0.17, 0.05, -0.16, 1.12, 0.325], ["ball", EYE, 0.11, 0.17, 0.05, 0.16, 1.12, 0.325]
        ].concat(hairParts(o.style || 0, o.hair));
        if (o.badge) main.push(["box", "#FFC83D", 0.15, 0.18, 0.06, 0.14, 0.66, 0.2], ["box", o.pants, 0.6, 0.12, 0.44, 0, 0.38, 0]);
        body.add(join(main));
        const legs = [-0.14, 0.14].map((x) => {
          const pivot = new T.Group(); pivot.position.set(x, 0.37, 0);
          pivot.add(join([["box", o.pants, 0.23, 0.3, 0.25, 0, -0.13, 0], ["box", shoe, 0.25, 0.16, 0.36, 0, -0.29, 0.05]]));
          body.add(pivot); return pivot;
        });
        const arms = [-1, 1].map((sd) => {
          const pivot = new T.Group(); pivot.position.set(sd * 0.36, 0.82, 0);
          pivot.add(join([["box", o.shirt, 0.2, 0.24, 0.22, sd * 0.01, -0.08, 0], ["cyl", o.skin, 0.15, 0.2, 0.15, sd * 0.03, -0.24, 0], ["ball", o.skin, 0.22, 0.22, 0.22, sd * 0.04, -0.38, 0]]));
          body.add(pivot); return pivot;
        });
        const sh = new T.Mesh(shadowGeo, shadowMat);
        sh.rotation.x = -Math.PI / 2; sh.position.y = 0.02;
        g.add(body, sh);
        g.scale.setScalar(o.size || 1);
        scene.add(g);
        return { g, body, legs, arms };
      }
      const me = person(ME);

      /* ---------- Quiet life (Chris, 2026-12-16) ----------
         Small things that move inside rooms, on walls, and outside, never in the hallway where the student walks.
         None of it can be tapped or scored, and "reduce motion" holds all of it still. */
      const still = KIT.reducedMotion();
      /* A room's career person stands by its main piece of furniture and waves once when the player comes near. Their
         square becomes solid, but only if every patient and department can still be reached afterwards. */
      const STAFF = { checkin: "CR-MEDASSIST", exam: "CR-NURSE", pharmacy: "CR-PHARMTECH", lab: "CR-LABSCI", rehab: "CR-PT" };
      const staff = [];
      const stillReachable = () => {
        const seen = new Uint8Array(W * H), q = [clinic.start.y * W + clinic.start.x];
        seen[q[0]] = 1;
        while (q.length) { const i = q.pop(), x = i % W, y = (i - x) / W; [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(([dx, dy]) => { const j = (y + dy) * W + x + dx; if (!solidAt(x + dx, y + dy) && !seen[j]) { seen[j] = 1; q.push(j); } }); }
        return patients.every((r) => [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => seen[(r.spot.y + dy) * W + r.spot.x + dx])) &&
          clinic.rooms.every((r) => seen[(r.doorSide === "S" ? r.y1 : r.y0) * W + r.door.x0] && seen[(r.doorSide === "S" ? r.y1 : r.y0) * W + r.door.x1]);
      };
      clinic.rooms.forEach((r) => {
        const entry = (window.CAST || []).find((c) => c.id === STAFF[r.type]), f = r.furniture[0];
        if (!entry || !f || !KIT.kkBuild) return;
        const inY = r.doorSide === "S" ? r.y1 : r.y0, fx = (f.x0 + f.x1) / 2, fy = (f.y0 + f.y1) / 2, cands = [];
        for (let y = r.y0; y <= r.y1; y++) for (let x = r.x0; x <= r.x1; x++) {
          if (solidAt(x, y) || (Math.abs(y - inY) < 2 && x >= r.door.x0 - 1 && x <= r.door.x1 + 1)) continue;
          if (r.spot && Math.max(Math.abs(x - r.spot.x), Math.abs(y - r.spot.y)) < 2) continue;
          const beside = (x >= f.x0 && x <= f.x1 && (y === f.y0 - 1 || y === f.y1 + 1)) || (y >= f.y0 && y <= f.y1 && (x === f.x0 - 1 || x === f.x1 + 1));
          if (beside) cands.push({ x, y, d: Math.hypot(x - fx, y - fy) });
        }
        cands.sort((a, b) => a.d - b.d);
        for (const c of cands.slice(0, 6)) {
          clinic.solid[c.y * W + c.x] = 1;
          if (!stillReachable()) { clinic.solid[c.y * W + c.x] = 0; continue; }
          const k = KIT.kkBuild(T, entry, clayMat, "idle", { fast: true }), g = new T.Group(), sh = new T.Mesh(shadowGeo, shadowMat);
          k.scale.setScalar((KIT.crPersonScale || 0.66) * 0.9);
          k.traverse((o) => { o.frustumCulled = false; if (o.geometry) keep(o.geometry); if (o.material && o.material !== clayMat) keep(o.material); });
          sh.rotation.x = -Math.PI / 2; sh.position.y = 0.02;
          g.add(k, sh); g.position.set(c.x + 0.5, 0, c.y + 0.5);
          const tx = r.spot ? r.spot.x : (r.x0 + r.x1) / 2, ty = r.spot ? r.spot.y : (r.y0 + r.y1) / 2;
          g.rotation.y = Math.atan2(tx - c.x, ty - c.y);
          scene.add(g);
          staff.push({ k, x: c.x + 0.5, z: c.y + 0.5, cur: "idle", t: (c.x * 7 + c.y) % 4, shown: -1, greeted: false });
          break;
        }
      });
      /* The entrance: two glass doors that slide apart when someone is near */
      const glassMat = keep(new T.MeshLambertMaterial({ color: 0x9dd3d0, transparent: true, opacity: 0.62 })), glassGeo = keep(new T.BoxGeometry(0.12, 1.5, 1.5));
      const doors = [-1, 1].map((sd) => { const m = new T.Mesh(glassGeo, glassMat); m.position.set(EX, 0.75, EZ + sd * 0.75); scene.add(m); return m; });
      let openBy = 0;
      /* A wall clock in the Front Desk that shows the real time, and a heartbeat screen in the Exam Room or Cardiology.
         Both stand on top of the room's wall away from the hallway, tipped back to face the camera. */
      const onWall = (r, wantX) => {
        /* The wall away from the hallway, so nothing stands beside the door sign */
        const y = r.doorSide === "N" ? r.y1 + 1 : r.y0 - 1, ok = () => true;
        let bestX = null;
        for (let x = r.x0; x <= r.x1; x++) if (ok(x) && (bestX === null || Math.abs(x - wantX) < Math.abs(bestX - wantX))) bestX = x;
        if (bestX === null) return null;
        const g = new T.Group(); g.position.set(bestX + 0.5, WALL + 0.34, y + 0.5); g.rotation.x = -0.85; scene.add(g); return g;
      };
      const board = (w, hgt, cw, ch) => { const c = document.createElement("canvas"); c.width = cw; c.height = ch; const tex = keep(new T.CanvasTexture(c)); const m = new T.Mesh(keep(new T.PlaneGeometry(w, hgt)), keep(new T.MeshBasicMaterial({ map: tex, transparent: true }))); return { c, g: c.getContext("2d"), tex, m }; };
      let clockFace = null, clockAt = -1;
      { const r = clinic.rooms.find((q) => q.type === "checkin"), at = r ? onWall(r, (r.x0 + r.x1) / 2) : null;
        if (at) { clockFace = board(0.95, 0.95, 128, 128); at.add(clockFace.m); } }
      const drawClock = () => {
        const d = new Date(), sec = still ? 0 : d.getSeconds(), stamp = d.getMinutes() * 60 + sec;
        if (!clockFace || stamp === clockAt) return;
        clockAt = stamp;
        const g = clockFace.g, hand = (turn, len, wide, color) => { g.save(); g.rotate(turn * Math.PI * 2); g.strokeStyle = color; g.lineWidth = wide; g.lineCap = "round"; g.beginPath(); g.moveTo(0, 6); g.lineTo(0, -len); g.stroke(); g.restore(); };
        g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, 128, 128); g.translate(64, 64);
        g.beginPath(); g.arc(0, 0, 60, 0, 7); g.fillStyle = "#3E8F88"; g.fill();
        g.beginPath(); g.arc(0, 0, 50, 0, 7); g.fillStyle = "#FFFDF7"; g.fill();
        for (let i = 0; i < 12; i++) { g.save(); g.rotate(i * Math.PI / 6); g.fillStyle = "#3B2A20"; g.fillRect(-2, -47, 4, i % 3 ? 7 : 12); g.restore(); }
        hand((d.getHours() % 12 + d.getMinutes() / 60) / 12, 26, 7, "#3B2A20"); hand(d.getMinutes() / 60, 38, 5, "#3B2A20");
        if (!still) hand(sec / 60, 42, 2.5, "#D9483F");
        g.beginPath(); g.arc(0, 0, 5, 0, 7); g.fillStyle = "#3B2A20"; g.fill();
        clockFace.tex.needsUpdate = true;
      };
      drawClock();
      let beat = null;
      { const r = clinic.rooms.find((q) => q.type === (clinic.plan === "afternoon" ? "cardio" : "exam")), bed = r && r.furniture.find((f) => f.kind === "bed"), at = r ? onWall(r, bed ? (bed.x0 + bed.x1) / 2 : (r.x0 + r.x1) / 2) : null;
        if (at) {
          const frame = new T.Mesh(keep(new T.PlaneGeometry(1.5, 0.66)), keep(new T.MeshBasicMaterial({ color: 0x33454b })));
          beat = board(1.34, 0.5, 256, 96); beat.tex.wrapS = T.RepeatWrapping;
          const g = beat.g; g.fillStyle = "#12313A"; g.fillRect(0, 0, 256, 96);
          g.strokeStyle = "#6BE38F"; g.lineWidth = 5; g.lineJoin = "round"; g.lineCap = "round"; g.beginPath();
          [[0, 56], [70, 56], [84, 44], [96, 56], [112, 56], [124, 14], [138, 84], [150, 56], [172, 56], [188, 40], [206, 56], [256, 56]].forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
          g.stroke(); beat.tex.needsUpdate = true;
          beat.m.position.z = 0.01; at.add(frame, beat.m);
        } }
      /* Fish in the waiting area's tank, and water falling in the garden fountain. Each is one batch. */
      const spots = (count, color) => { const im = new T.InstancedMesh(GEO.ball, keep(new T.MeshLambertMaterial({ color })), Math.max(1, count)); im.count = count; im.frustumCulled = false; scene.add(im); return im; };
      const fish = spots(tanks.length * 3, 0xffffff), drops = spots(10, 0xcfeef5), LM = new T.Matrix4(), LP = new T.Vector3(), LQ = new T.Quaternion(), LS = new T.Vector3();
      tanks.forEach((b, i) => [0, 1, 2].forEach((j) => fish.setColorAt(i * 3 + j, col.set(["#F28C28", "#FFC83D", "#E5484D"][j]))));
      let lifeT = 0;
      const moveLife = (dt) => {
        lifeT += still ? 0 : dt;
        tanks.forEach((b, i) => [0, 1, 2].forEach((j) => {
          const a = lifeT * (0.5 + j * 0.13) + j * 2.1 + i;
          LP.set(Math.cos(a) * (0.6 - j * 0.1), 1.25, -0.1 + Math.sin(a * 2) * 0.13); LQ.setFromAxisAngle(UP, -Math.atan2(Math.cos(a * 2) * 0.26, -Math.sin(a) * 0.5));
          LM.compose(LP, LQ, LS.set(0.2, 0.07, 0.1)); LM.premultiply(b); fish.setMatrixAt(i * 3 + j, LM);
        }));
        if (tanks.length) fish.instanceMatrix.needsUpdate = true;
        for (let i = 0; i < 10; i++) {
          const u = (lifeT * 0.55 + i * 0.37) % 1, a = i * Math.PI * 2 / 5 + 0.3, rr = 0.42 + u * 0.52;
          LP.set(PLAZA.x + Math.sin(a) * rr, 1.46 + Math.sin(u * Math.PI) * 0.22 - u * 0.86, PLAZA.z + Math.cos(a) * rr);
          LM.compose(LP, LQ.identity(), LS.set(0.11, 0.14, 0.11)); drops.setMatrixAt(i, LM);
        }
        drops.instanceMatrix.needsUpdate = true;
        if (beat && !still) beat.tex.offset.x = (lifeT * 0.3) % 1;
        drawClock();
        /* The doors */
        const near = (x, z) => Math.hypot(x - EX, z - EZ) < 3.4, want = near(player.x, player.z) || guests.some((g) => g.state !== "seated" && near(g.x, g.z)) ? 1 : 0;
        openBy = still ? want : openBy + (want - openBy) * Math.min(1, dt * 5);
        doors.forEach((m, i) => { const sd = i ? 1 : -1; m.scale.z = 1 - 0.86 * openBy; m.position.z = EZ + sd * (0.75 + 0.86 * openBy * 0.75); });
        /* The staff */
        staff.forEach((p) => {
          const d = Math.hypot(player.x - p.x, player.z - p.z);
          if (d < 3 && !p.greeted && !still) { p.greeted = true; p.cur = "wave"; p.t = 0; p.shown = -1; }
          else if (d > 6) p.greeted = false;
          p.t += dt;
          const n = KIT.kkClip(p.cur).n, step = p.cur === "idle" ? 1 : 0.5;
          if (p.cur === "wave" && p.t * 14 >= n) { p.cur = "idle"; p.t = 0; p.shown = -1; }
          const f = Math.floor(((p.t * (p.cur === "idle" ? 8 : 14)) % KIT.kkClip(p.cur).n) / step) * step;
          if (f !== p.shown) { p.shown = f; p.k.play(p.cur, f); }
        });
      };
      patients.forEach((r, i) => {
        const p = person({ aid: r.look.aid, model: r.look.model, shirt: r.look.shirt, pants: r.look.pants, skin: r.look.skin, hair: r.look.hair, style: r.look.style, size: 0.8 + ((clinic.seed + i) % 3) * 0.07 });
        p.g.position.set(r.spot.x + 0.5, 0, r.spot.y + 0.5);
        p.g.rotation.y = r.doorSide === "S" ? 0 : Math.PI;
        const wait = bang("#FFC83D", "!", "#1F2A44"), ok = bang("#2E9E5B", "✓", "#FFFFFF");
        wait.position.set(r.spot.x + 0.5, 2.35, r.spot.y + 0.5); ok.position.copy(wait.position); ok.visible = false;
        scene.add(wait, ok);
        r.view = { p, wait, ok, hop: 0 };
      });
      /* Afternoon Shift patients, and a star over the right door when a student needs help finding it */
      const addGuest = (g) => {
        const i = g.n + clinic.seed;
        const p = person({ aid: g.look.aid, model: g.look.model, shirt: g.look.shirt, pants: g.look.pants, skin: g.look.skin, hair: g.look.hair, style: g.look.style, size: 0.8 + (i % 3) * 0.07 });
        const wait = bang("#FFC83D", "!", "#1F2A44"), ok = bang("#2E9E5B", "✓", "#FFFFFF");
        ok.visible = false;
        scene.add(wait, ok);
        g.view = { p, wait, ok };
        p.g.rotation.y = g.face;
      };
      const star = bang("#FFC83D", "★", "#1F2A44");
      star.visible = false;
      scene.add(star);
      /* Yellow ring where the player tapped */
      const ring = new T.Mesh(keep(new T.RingGeometry(0.28, 0.4, 24)), keep(new T.MeshBasicMaterial({ color: 0xffc83d, transparent: true })));
      ring.rotation.x = -Math.PI / 2; ring.position.y = 0.03; ring.visible = false;
      scene.add(ring);
      let ringT = 0;

      /* Tap or click the floor to walk there */
      const ray = new T.Raycaster(), ground = new T.Plane(UP, 0), hit = new T.Vector3(), ndc = new T.Vector2();
      let down = null;
      canvas.addEventListener("pointerdown", (e) => { down = { x: e.clientX, y: e.clientY }; });
      canvas.addEventListener("pointerup", (e) => {
        if (!down || Math.hypot(e.clientX - down.x, e.clientY - down.y) > 12) return;
        const b = canvas.getBoundingClientRect();
        ndc.set(((e.clientX - b.left) / b.width) * 2 - 1, -((e.clientY - b.top) / b.height) * 2 + 1);
        ray.setFromCamera(ndc, camera);
        if (!ray.ray.intersectPlane(ground, hit)) return;
        if (walkTo(hit.x, hit.z)) {
          const end = path[path.length - 1];
          ring.position.set(end.x, 0.03, end.z); ring.visible = true; ringT = 1;
          KIT.sfx.tap();
        }
      });

      const size = () => {
        const w = el.clientWidth || 800, hh = el.clientHeight || 560;
        renderer.setSize(w, hh, false);
        camera.aspect = w / hh; camera.updateProjectionMatrix();
      };
      const ro = "ResizeObserver" in window ? new ResizeObserver(size) : null;
      if (ro) ro.observe(el);
      window.addEventListener("resize", size);

      const camAt = new T.Vector3(player.x, 0, player.z), camOff = new T.Vector3(0, 14.5, 9.6), want = new T.Vector3(), wantOff = new T.Vector3();
      const calm = KIT.reducedMotion();
      let slow = 0, frames = 0, first = true;
      el.append(canvas);

      /* A small picture of a character's head, drawn from the same 3D model, for the speech bubble */
      const pScene = new T.Scene(), pCam = new T.PerspectiveCamera(23, 1, 0.5, 20), pTarget = keep(new T.WebGLRenderTarget(160, 160));
      pScene.add(new T.HemisphereLight(0xfff1dc, 0xb98f6a, 0.7));
      { const l = new T.DirectionalLight(0xffe6c4, 0.45); l.position.set(-3, 5, 6); pScene.add(l); }
      pCam.position.set(0.55, 1.45, 2.9); pCam.lookAt(0, 1.08, 0);
      const pCache = {};
      function portrait(o, id) {
        if (!o || !o.model || !KIT.crPersonRig) return null;
        if (!pCache[id]) {
          const own = [], kp = (x) => { own.push(x); return x; }, rig = KIT.crPersonRig(T, o.model, Object.assign({}, o, { aid: o.aid === "glasses" ? "glasses" : null }), clayMat, kp);
          pScene.add(rig.body);
          const px = new Uint8Array(160 * 160 * 4);
          renderer.setRenderTarget(pTarget); renderer.setClearColor(0x000000, 0); renderer.clear(); renderer.render(pScene, pCam);
          renderer.readRenderTargetPixels(pTarget, 0, 0, 160, 160, px);
          renderer.setRenderTarget(null);
          pScene.remove(rig.body); own.forEach((x) => x.dispose());
          const c = document.createElement("canvas"); c.width = c.height = 160;
          const g2 = c.getContext("2d"), im = g2.createImageData(160, 160);
          for (let y = 0; y < 160; y++) im.data.set(px.subarray((159 - y) * 640, (160 - y) * 640), y * 640);
          g2.putImageData(im, 0, 0);
          pCache[id] = c.toDataURL();
        }
        return h("img", { class: "cr-face", src: pCache[id], alt: "" });
      }

      return {
        portrait,
        draw(dt) {
          /* Player */
          me.g.position.set(player.x, 0, player.z);
          let turn = player.face - me.g.rotation.y;
          turn = Math.atan2(Math.sin(turn), Math.cos(turn));
          me.g.rotation.y += turn * Math.min(1, dt * 14);
          const sw = player.moving ? Math.sin(clock * 11) * 0.7 : 0;
          me.legs[0].rotation.x = sw; me.legs[1].rotation.x = -sw;
          me.arms[0].rotation.x = -sw * 0.8; me.arms[1].rotation.x = sw * 0.8;
          me.body.position.y = player.moving && !calm ? Math.abs(Math.sin(clock * 11)) * 0.05 : 0;
          /* Patients */
          patients.forEach((r, i) => {
            const v = r.view;
            if (!calm) v.wait.position.y = 2.35 + Math.sin(clock * 3 + i) * 0.12;
            if (v.hop > 0) { v.hop = Math.max(0, v.hop - dt); v.p.body.position.y = (v.p.baseY || 0) + (calm || v.p.seated || v.p.calm ? 0 : Math.abs(Math.sin(v.hop * 9)) * 0.3); v.p.arms[0].rotation.z = -2.4; v.p.arms[1].rotation.z = 2.4; }
            else if (r.done) { v.p.arms[0].rotation.z = 0; v.p.arms[1].rotation.z = 2.6 + Math.sin(clock * 6) * 0.3; }
          });
          guests.forEach((g) => {
            const v = g.view;
            v.p.g.position.set(g.x, 0, g.z);
            let gt = g.face - v.p.g.rotation.y;
            gt = Math.atan2(Math.sin(gt), Math.cos(gt));
            v.p.g.rotation.y += gt * Math.min(1, dt * 12);
            const gs = g.moving ? Math.sin(clock * 11 + 1) * 0.7 : 0;
            if (!v.p.seated) { v.p.legs[0].rotation.x = gs; v.p.legs[1].rotation.x = -gs; }
            v.p.arms[0].rotation.x = -gs * 0.8; v.p.arms[1].rotation.x = gs * 0.8;
            v.wait.visible = g.state === "wait"; v.ok.visible = g.state === "seated";
            v.wait.position.set(g.x, 2.35 + (calm ? 0 : Math.sin(clock * 3) * 0.12), g.z); v.ok.position.set(g.x, 2.35, g.z);
            if (g.hop > 0) { g.hop = Math.max(0, g.hop - dt); v.p.body.position.y = (v.p.baseY || 0) + (calm || v.p.seated || v.p.calm ? 0 : Math.abs(Math.sin(g.hop * 9)) * 0.3); v.p.arms[0].rotation.z = -2.4; v.p.arms[1].rotation.z = 2.4; }
            else if (g.state === "seated") { v.p.body.position.y = v.p.baseY || 0; v.p.arms[0].rotation.z = 0; v.p.arms[1].rotation.z = 2.6 + Math.sin(clock * 6) * 0.3; }
          });
          /* Play each person's animation (kk-people.js) */
          if (me.tick) me.tick(dt);
          patients.forEach((r) => { if (r.view.p.tick) r.view.p.tick(dt); });
          guests.forEach((g) => { if (g.view.p.tick) g.view.p.tick(dt); });
          moveLife(dt);
          hintLine(clinic.plan === "afternoon" ? beaconRoom : null);
          star.visible = !!beaconRoom && mode !== "task";
          if (beaconRoom) star.position.set((beaconRoom.door.x0 + beaconRoom.door.x1 + 1) / 2, 3.1 + (calm ? 0 : Math.sin(clock * 4) * 0.15), beaconRoom.door.y0 + 0.5);
          if (ring.visible) { ringT -= dt * 1.2; ring.material.opacity = Math.max(0, ringT); ring.scale.setScalar(1 + (1 - ringT) * 0.6); if (ringT <= 0 || !path) ring.visible = false; }
          /* Camera follows the player and moves in close during a patient's task */
          if (mode === "task" && focus) { want.set((player.x + focus.x) / 2, 0.6, (player.z + focus.z) / 2); wantOff.set(0, 8.2, 6.6); }
          else { want.set(player.x, 0, player.z - 0.8); wantOff.set(0, 14.5, 9.6); }
          signs.forEach((sp) => { sp.visible = mode !== "task"; });
          const k = first || calm ? 1 : 1 - Math.exp(-dt * 4.5);
          first = false;
          camAt.lerp(want, k); camOff.lerp(wantOff, k);
          camera.position.copy(camAt).add(camOff);
          camera.lookAt(camAt);
          renderer.render(scene, camera);
          /* Slow device? Draw a softer picture so the game stays smooth. */
          slow += dt; frames++;
          if (frames === 90) { if (slow / frames > 0.045 && ratio > 0.6) { ratio = Math.max(0.6, ratio * 0.75); renderer.setPixelRatio(ratio); size(); } slow = 0; frames = 0; }
        },
        size, addGuest,
        destroy() {
          if (ro) ro.disconnect();
          window.removeEventListener("resize", size);
          trash.forEach((x) => x.dispose && x.dispose());
          renderer.dispose();
          if (renderer.forceContextLoss) renderer.forceContextLoss();
        },
        info: () => renderer.info.render
      };
    }

    function frame(now) {
      if (dead) return;
      raf = requestAnimationFrame(frame);
      const dt = Math.min(0.05, (now - last) / 1000 || 0.016);
      last = now;
      step(dt);
      subs.forEach((f) => f(dt));
      if (gl) gl.draw(dt);
    }

    const api = {
      el, player, clinic, patients,
      get is3D() { return !!gl; },
      portrait: (o, id) => (gl ? gl.portrait(o, id) : null),
      get mode() { return mode; },
      get walking() { return !!path; },
      start() { if (gl) gl.size(); last = performance.now(); raf = requestAnimationFrame(frame); },
      onTick(f) { subs.push(f); },
      goTo(room) { if (mode !== "walk" || room.done) return false; path = findPath(beside(room)); stuck = 0; return !!path; },
      walkTo,
      /* Called by the mission when a patient's task is finished */
      finish(room) { room.done = true; if (room.view) { room.view.wait.visible = false; room.view.ok.visible = true; room.view.hop = 1.4; } },
      release() { mode = "walk"; focus = null; clearKeys(); },
      /* ----- Afternoon Shift ----- */
      get guest() { return guest; },
      get beaconRoom() { return beaconRoom; },
      /* A new patient waits on the entrance mat, on the side away from the player */
      spawnGuest(n, name) {
        const x = clinic.start.x + 0.5, up = clinic.start.y - 0.5, down = clinic.start.y + 1.5;
        const z = Math.abs(player.z - up) > Math.abs(player.z - down) ? up : down;
        guest = { n, x, z, face: clinic.entrance.side === "W" ? Math.PI / 2 : -Math.PI / 2, state: "wait", moving: false, hop: 0, look: withAid(lookFor(n + clinic.seed, name), n * 3 + clinic.seed + 1, null) };
        guests.push(guest);
        if (gl) gl.addGuest(guest);
        return guest;
      },
      follow() { if (guest) { guest.state = "follow"; trail = []; inRoom = null; } mode = "walk"; focus = null; clearKeys(); },
      hold() { mode = "task"; path = null; if (guest) { focus = { x: guest.x, z: guest.z }; guest.moving = false; } },
      /* Walk the player, with the patient following, from the doorway to the middle of the room. Then hold, and call done. */
      walkIn(room, done) {
        const cx = Math.floor((room.x0 + room.x1) / 2), cy = Math.floor((room.y0 + room.y1) / 2), goals = [];
        for (let rad = 0; rad <= 2 && !goals.length; rad++)
          for (let y = cy - rad; y <= cy + rad; y++) for (let x = cx - rad; x <= cx + rad; x++) if (x >= room.x0 && x <= room.x1 && y >= room.y0 && y <= room.y1 && !solidAt(x, y)) goals.push({ x, y });
        clearKeys(); mode = "enter"; enterDone = done || null; stuck = 0;
        path = goals.length ? findPath(goals) : null;
      },
      seat(room) { room.done = true; beaconRoom = null; if (guest) { guest.state = "seated"; guest.moving = false; guest.hop = 1.4; guest = null; } },
      beacon(room) { beaconRoom = room; },
      goInto(room) {
        if (mode !== "walk") return false;
        path = findPath([{ x: room.door.x0, y: room.doorSide === "S" ? room.y1 - 1 : room.y0 + 1 }]); stuck = 0;
        return !!path;
      },
      goToGuest() {
        if (mode !== "walk" || !guest) return false;
        const gx = Math.floor(guest.x), gy = Math.floor(guest.z);
        path = findPath([[1, 0], [-1, 0], [0, 1], [0, -1], [0, 0]].map(([dx, dy]) => ({ x: gx + dx, y: gy + dy })).filter((p) => !solidAt(p.x, p.y))); stuck = 0;
        return !!path;
      },
      info: () => (gl ? gl.info() : null),
      destroy() {
        dead = true; cancelAnimationFrame(raf);
        document.removeEventListener("keydown", onKey); document.removeEventListener("keyup", onKey); window.removeEventListener("blur", clearKeys);
        if (gl) gl.destroy();
      }
    };
    return api;
  };
})();
