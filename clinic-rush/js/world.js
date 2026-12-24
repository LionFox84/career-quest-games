/* The 3D clinic: draws the floor plan from gen.js with three.js, moves the player,
   and tells the mission when the player reaches a patient.

   The light, the materials, and the garden come from clay-cr.js, and what is in the rooms comes from rooms-cr.js.

   Built for school Chromebooks:
   - The walls, the furniture, and everything else that never moves are joined into a few big meshes, cut into squares,
     so only the part of the clinic that is in view is drawn.
   - The building's shadow is worked out once. Nothing is loaded from an image file.
   - The picture gets a little less sharp by itself if the device is slow.
   If 3D is not available, the same game runs on a flat map (see map.js). */
(function () {
  const { h } = KIT;
  const T = window.THREE, V = KIT.vg3d;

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

  /* Which way a piece of furniture faces, by the wall it stands against */
  const TURN = { N: 0, S: Math.PI, W: Math.PI / 2, E: -Math.PI / 2 };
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
    let guest = null, trail = [], inRoom = null, beaconRoom = null, enterDone = null, rootPics = true;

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
      const CL = KIT.crClay;
      if (!CL || !CL.furnish || !KIT.crPersonRig) throw new Error("The clay files are not loaded");   // the game then uses the flat map
      const canvas = h("canvas", { class: "cr-canvas", "aria-label": opts.label || "" });
      const renderer = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: "low-power" });
      let ratio = Math.min(window.devicePixelRatio || 1, 1.5);
      renderer.setPixelRatio(ratio);
      const scene = new T.Scene();
      const camera = new T.PerspectiveCamera(42, 1.5, 0.5, 120);
      scene.add(new T.HemisphereLight());
      const sun = new T.DirectionalLight();   // CL.begin sets the colors and places of both lights
      scene.add(sun);
      const trash = [];
      const keep = (x) => { trash.push(x); return x; };
      const clay = CL.begin({ renderer, scene, sun, keep, W, H, calm: KIT.reducedMotion() });
      const matte = (o) => {
        const m = CL.mat(Object.assign({ plain: !o.vertexColors, key: o.vertexColors ? "clinic" : "clinicplain" }, o.even ? { key: "clinicwall", frag: "diffuseColor.rgb *= .965;\n" } : {}));
        if (o.color !== undefined) m.color.set(o.color);
        if (o.transparent) { m.transparent = true; m.opacity = o.opacity; }
        return m;
      };
      /* A thing that never moves: it makes a shadow and shows one */
      const still3 = (m) => { m.castShadow = m.receiveShadow = true; scene.add(m); return m; };
      /* The same for a big shape that covers the clinic: cut into squares, so only the part in view is drawn */
      const spread = (geo, mat, size) => V.clay.cells(geo, size || 7).forEach((g) => still3(new T.Mesh(keep(g), mat)));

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

      /* Floor: one painted picture for the whole clinic, with a soft edge beside each wall. Outside is grass. */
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
      for (let i = 0; i < W * H * 20; i++) rnd();   // keeps each clinic number's garden the same as it has always been
      fg.fillStyle = "rgba(255,255,255,.2)"; for (let y = 0; y < H; y++) for (let x = y % 2; x < W; x += 2) fg.fillRect(x * PX, y * PX, PX, PX);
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

      /* Under and beside each wall: a pale base, with a soft shadow falling from it */
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (isWall(x, y)) { fg.fillStyle = LOOK.hall; fg.fillRect(x * PX, y * PX, PX, PX); }
      fg.shadowColor = "rgba(40,60,70,.22)"; fg.shadowBlur = 22; fg.fillStyle = LOOK.base;
      runs.forEach((q) => fg.fillRect(q.x0 * PX, q.z0 * PX, (q.x1 - q.x0) * PX, (q.z1 - q.z0) * PX));
      fg.shadowColor = "transparent"; fg.shadowBlur = 0;
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (clinic.tiles[y * W + x] === 0) fg.clearRect(x * PX, y * PX, PX, PX);
      const floorTex = keep(new T.CanvasTexture(fc));
      const floorMesh = new T.Mesh(keep(new T.PlaneGeometry(W, H)), CL.floor(floorTex));
      floorMesh.rotation.x = -Math.PI / 2; floorMesh.position.set(W / 2, 0, H / 2);
      scene.add(floorMesh); floorMesh.renderOrder = 2;   // the ground is drawn last, so what stands on it is not painted twice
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
      scene.add(CL.grass(W, H));

      /* Everything that never moves is put on one builder and becomes one mesh further down. put() adds a rounded shape. */
      const UP = new T.Vector3(0, 1, 0), mold = V.Clay(), sprouts = [];
      const put = (shape, sx, sy, sz, color, x, y, z, ry) => { const f = V.clay.fine(shape, sx, sy, sz); mold.put(f[0], color, x, y, z, ry || 0, 0, 0, f[1], f[2], f[3]); };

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

      const defibs = [], tanks = [];
      clinic.rooms.forEach((r, ri) => r.furniture.forEach((f, i) => {
        const base = new T.Matrix4().makeRotationY(TURN[f.wall]).setPosition((f.x0 + f.x1 + 1) / 2, 0, (f.y0 + f.y1 + 1) / 2);
        /* low: against the wall nearest the camera. out: which end of the piece is farther from the room's door, for a bed's curtain */
        const doorX = (r.door.x0 + r.door.x1) / 2, inY = r.doorSide === "S" ? r.y1 : r.y0;
        const out = f.wall === "N" || f.wall === "S" ? ((f.x0 + f.x1) / 2 < doorX ? -1 : 1) * (f.wall === "N" ? 1 : -1) : ((f.y0 + f.y1) / 2 < inY ? -1 : 1) * (f.wall === "E" ? 1 : -1);
        mold.under(base, () => CL.furnish(mold, f.kind, r.type, { low: f.wall === "S", n: ri + i, out }));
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
        sprouts.push(k < 0.45 ? ["tree", x, z, 2.5 + k * 1.6, (k * 9) % 1] : k < 0.7 ? ["bush", x, z, 1.5 + k * 0.5, (k * 9) % 1] : ["flower", x, z, 1.15, (k * 9) % 1]);
      }
      /* More garden further out, so the grass is not bare when the camera is near an edge of the clinic or the screen
         is tall. It has its own random numbers, so the clinic and the garden above stay exactly as they were.
         Mostly bushes, which cost the fewest triangles. */
      { let gs = ((clinic.seed >>> 0) || 7) ^ 0x5bd1e995;
        const gr = () => { gs = (gs * 1664525 + 1013904223) >>> 0; return gs / 4294967296; };
        for (let i = 0; i < 340; i++) {
          const x = -17 + gr() * (W + 34), z = -16 + gr() * (H + 27), k = gr(), s = 0.9 + gr() * 0.6, turn = gr();
          if (!outside(x, z) || (Math.abs(z - clinic.entrance.y - 0.5) < 2.4 && (x < 0 || x > W))) continue;
          const rad = k < 0.3 ? 1.2 : k < 0.72 ? 0.9 : 0.5;
          if (planted.some((q) => Math.hypot(q[0] - x, q[1] - z) < rad + (q[2] || 0.8))) continue;
          planted.push([x, z, rad]);
          sprouts.push([k < 0.3 ? "tree" : k < 0.72 ? "bush" : "flower", x, z, (k < 0.3 ? 2.6 : k < 0.72 ? 1.5 : 1.15) * s, turn]);
        }
      }
      /* On the near side of the building a tree would stand in front of a room, its wall sign, or a person. Bushes go there. */
      sprouts.forEach((p) => { if (p[0] !== "flower" && p[1] > -2 && p[1] < W + 2 && p[2] > H && p[2] < H + 4.5) { p[0] = "bush"; p[2] = Math.max(p[2], H + 1.8); p[3] = Math.min(p[3], 1.7); } });
      CL.garden(sprouts, mold, spread);
      /* The walkway: paving from the door to the garden, then stepping stones leading on */
      { const PAVE = "#E6DAC3", EDGE = "#CFC3AC";
        put("box", 5.2, 0.08, 2.5, EDGE, EX + OUT * 3.1, -0.01, EZ); put("box", 5.2, 0.1, 2.2, PAVE, EX + OUT * 3.1, 0, EZ);
        put("cyl", PLAZA.r * 2 + 0.3, 0.08, PLAZA.r * 2 + 0.3, EDGE, PLAZA.x, -0.01, PLAZA.z); put("cyl", PLAZA.r * 2, 0.1, PLAZA.r * 2, PAVE, PLAZA.x, 0, PLAZA.z);
        for (let i = 1; i <= 4; i++) put("cyl", 1.1, 0.08, 0.9, "#E3D2B4", PLAZA.x + OUT * (PLAZA.r + i * 1.5 - 0.2), 0, EZ + (i % 2 ? 0.25 : -0.25), i);
        mold.at(PLAZA.x, 0, PLAZA.z, 0, 1, () => CL.OUTDOOR.fountain(mold));
        /* Benches around it, facing the water, with a flower bed between each pair. The side toward the door stays open. */
        const away = OUT > 0 ? Math.PI / 2 : -Math.PI / 2;
        [0, Math.PI, away].forEach((a) => mold.at(PLAZA.x + Math.sin(a) * 2.45, 0.05, PLAZA.z + Math.cos(a) * 2.45, a + Math.PI, 1, () => CL.OUTDOOR.parkbench(mold)));
        [0.25, 0.75, 1.25, 1.75].forEach((q, i) => mold.at(PLAZA.x + Math.sin(q * Math.PI) * 2.55, 0.04, PLAZA.z + Math.cos(q * Math.PI) * 2.55, 0, 1, () => CL.OUTDOOR.flowerbed(mold, i)));
        /* The ambulance, on its own parking pad */
        put("box", 3.6, 0.08, 5.0, "#C4C8C6", AMB.x, -0.01, AMB.z);
        [-1.5, 1.5].forEach((dx) => put("box", 0.12, 0.09, 4.4, "#FBF7EE", AMB.x + dx, 0, AMB.z));
        mold.at(AMB.x, 0.03, AMB.z, 0, 1, () => CL.OUTDOOR.ambulance(mold));
      }
      /* A hand-cleaning station on the hallway wall beside each room that sees patients */
      clinic.rooms.filter((r) => r.patient || r.dept).forEach((r) => {
        const y = r.door.y0, x = isWall(r.door.x1 + 2, y) ? r.door.x1 + 1.75 : r.door.x0 - 0.75, face = r.doorSide === "S" ? 1 : -1, z = y + 0.5 + face * (TH / 2 + 0.07);
        mold.at(x, 0, z, face > 0 ? 0 : Math.PI, 1, () => CL.OUTDOOR.handClean(mold));
      });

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
        spread(wg, matte({ vertexColors: true, even: true }));
      }
      /* Signs and markers are small pictures that always face the camera */
      function sprite(draw, w, hgt, sx, sy) {
        const c = document.createElement("canvas");
        c.width = w; c.height = hgt;
        draw(c.getContext("2d"));
        const tex = CL.picture(keep(new T.CanvasTexture(c)));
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
        const sign = (pic) => sprite((g) => {
          pill(g, wpx, 64, st.tag, "#3B2A20");
          g.font = "900 34px Nunito, Roboto, 'Segoe UI', system-ui, sans-serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillStyle = st.ink;
          g.fillText(name, wpx / 2 + (mark ? 20 : 0), 34);
          if (pic) { g.fillStyle = "#fff"; g.beginPath(); g.arc(42, 32, 25, 0, 7); g.fill(); g.translate(22, 12); g.scale(40 / 48, 40 / 48); KIT.crRootPic.paint(g, r.type); }
          else if (mark) { g.translate(46, 32); g.scale(14, 14); g.fill(new Path2D(mark)); }
        }, wpx, 64, wpx / 64 * (pic ? 0.8 : 0.62), pic ? 0.8 : 0.62);
        /* A department has two signs: with its shape, and with its word root picture (rootPics below). One shows at a time. */
        [false].concat(clinic.plan === "afternoon" && KIT.crRootPic.has(r.type) ? [true] : []).forEach((pic) => {
          const sp = sign(pic);
          sp.position.set((r.door.x0 + r.door.x1 + 1) / 2, 2.05, r.door.y0 + 0.5);
          scene.add(sp);
          signs.push({ sp, show: () => (pic ? rootPics : !(rootPics && clinic.plan === "afternoon" && KIT.crRootPic.has(r.type))) });
        });
      });
      const bang = (fill, mark, ink) => sprite((g) => {
        g.beginPath(); g.arc(48, 44, 38, 0, 7); g.fillStyle = fill; g.fill(); g.lineWidth = 7; g.strokeStyle = "#1F2A44"; g.stroke();
        g.beginPath(); g.moveTo(34, 76); g.lineTo(48, 100); g.lineTo(62, 76); g.closePath(); g.fillStyle = "#1F2A44"; g.fill();
        g.font = "900 54px Nunito, Roboto, system-ui, sans-serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillStyle = ink; g.fillText(mark, 48, 47);
      }, 96, 104, 0.9, 0.98);

      const clayMat = matte({ vertexColors: true });
      /* A red defibrillator kit sits on top of each cabinet */
      defibs.forEach((base) => {
        const m = KIT.crAid ? KIT.crAid(T, "defib", clayMat, keep) : null;
        if (!m) return;
        const holder = new T.Group();
        holder.applyMatrix4(base); m.position.set(0, 1.28, -0.12); m.scale.setScalar(0.85); m.castShadow = m.receiveShadow = true; holder.add(m); scene.add(holder);
      });
      const ME = { badge: true, model: CAST[0] };
      let shaded = false;
      const inView = new T.Frustum(), eye = new T.Matrix4(), near = new T.Sphere(new T.Vector3(), 1.9);
      const leans = [];   // people's shadows keep pointing away from the sun however the person turns
      /* A person built from the shared KayKit characters (kk-people.js), with a soft shadow */
      function person(o) {
        const rig = KIT.crPersonRig(T, o.model, o, clayMat, keep); if (o.aid) KIT.crAddAid(T, rig, o.aid, clayMat, keep);
        const g = new T.Group(), sh = CL.under(keep);
        rig.body.traverse((x) => { x.receiveShadow = !!x.isMesh; }); leans.push([sh, g]);
        g.add(rig.body, sh);
        g.scale.setScalar(o.size || 1);
        scene.add(g);
        return { g, body: rig.body, legs: rig.legs, arms: rig.arms, seated: !!rig.seated, calm: !!rig.calm, baseY: rig.baseY || 0, tick: rig.tick };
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
          const k = KIT.kkBuild(T, entry, clayMat, "idle", { fast: true }), g = new T.Group(), sh = CL.under(keep);
          k.traverse((x) => { x.receiveShadow = !!x.isMesh; }); leans.push([sh, g]);
          k.scale.setScalar((KIT.crPersonScale || 0.66) * 0.9);
          k.traverse((o) => { o.frustumCulled = false; if (o.geometry) keep(o.geometry); if (o.material && o.material !== clayMat) keep(o.material); });
          g.add(k, sh); g.position.set(c.x + 0.5, 0, c.y + 0.5);
          const tx = r.spot ? r.spot.x : (r.x0 + r.x1) / 2, ty = r.spot ? r.spot.y : (r.y0 + r.y1) / 2;
          g.rotation.y = Math.atan2(tx - c.x, ty - c.y);
          scene.add(g);
          staff.push({ k, x: c.x + 0.5, z: c.y + 0.5, cur: "idle", t: (c.x * 7 + c.y) % 4, shown: -1, greeted: false });
          break;
        }
      });
      /* Each room's extra pieces. Then everything built so far becomes one mesh. */
      const extra = new Map();
      { const take = (x, y) => { if (clinic.solid[y * W + x]) return false; clinic.solid[y * W + x] = 1; if (stillReachable()) return true; clinic.solid[y * W + x] = 0; return false; };
        clinic.rooms.forEach((r) => extra.set(r, CL.extras(mold, r, { solid: solidAt, take })));
        spread(mold.geo(), matte({ vertexColors: true })); }
      /* The entrance: two glass doors that slide apart when someone is near */
      const glassMat = matte({ color: 0x9dd3d0, transparent: true, opacity: 0.62 }), glassGeo = keep(new T.BoxGeometry(0.12, 1.5, 1.5));
      const doors = [-1, 1].map((sd) => { const m = new T.Mesh(glassGeo, glassMat); m.position.set(EX, 0.75, EZ + sd * 0.75); scene.add(m); return m; });
      let openBy = 0;
      /* A wall clock in the Front Desk that shows the real time, and a heartbeat screen in the Exam Room or Cardiology.
         Both stand on top of the room's wall away from the hallway, tipped back to face the camera. */
      const stands = V.Clay();
      const onWall = (r, wantX, what) => {
        /* The wall away from the hallway, so nothing stands beside the door sign. Everything is on a stand that rests on the
           wall, so nothing looks like it floats (Chris, 2026-12-22). */
        const y = r.doorSide === "N" ? r.y1 + 1 : r.y0 - 1, x = Math.max(r.x0, Math.min(r.x1, Math.round(wantX)));
        return CL.stand(stands, what, x + 0.5, WALL, y + 0.5);
      };
      const hang = (m, at) => { m.applyMatrix4(at); scene.add(m); return m; };
      const board = (w, hgt, cw, ch) => { const c = document.createElement("canvas"); c.width = cw; c.height = ch; const tex = CL.picture(keep(new T.CanvasTexture(c))); const m = new T.Mesh(keep(new T.PlaneGeometry(w, hgt)), keep(new T.MeshBasicMaterial({ map: tex, transparent: true }))); return { c, g: c.getContext("2d"), tex, m }; };
      let clockFace = null, clockAt = -1;
      { const r = clinic.rooms.find((q) => q.type === "checkin"), at = r ? onWall(r, (r.x0 + r.x1) / 2, "clock") : null;
        if (at) { clockFace = board(0.95, 0.95, 128, 128); hang(clockFace.m, at); } }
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
      { const r = clinic.rooms.find((q) => q.type === (clinic.plan === "afternoon" ? "cardio" : "exam")), bed = r && r.furniture.find((f) => f.kind === "bed"), at = r ? onWall(r, bed ? (bed.x0 + bed.x1) / 2 : (r.x0 + r.x1) / 2, "screen") : null;
        if (at) {
          beat = board(1.34, 0.5, 256, 96); beat.tex.wrapS = T.RepeatWrapping;
          const g = beat.g; g.fillStyle = "#12313A"; g.fillRect(0, 0, 256, 96);
          g.strokeStyle = "#6BE38F"; g.lineWidth = 5; g.lineJoin = "round"; g.lineCap = "round"; g.beginPath();
          [[0, 56], [70, 56], [84, 44], [96, 56], [112, 56], [124, 14], [138, 84], [150, 56], [172, 56], [188, 40], [206, 56], [256, 56]].forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
          g.stroke(); beat.tex.needsUpdate = true;
          beat.m.position.z = 0.01; hang(beat.m, at);
        } }
      /* Posters, on the same wall. All of them are drawn on one canvas and shown by one mesh. A department's poster shows
         the part of the body it cares for only after its patient is there, so it never gives the door away. */
      const PW = 384, PH = 256, hung = clinic.rooms.filter((r) => CL.hasPoster(r.type)), posters = {};
      { const cols = Math.min(3, hung.length || 1), rows = Math.ceil(hung.length / cols) || 1, c = document.createElement("canvas"), P = [], N = [], UV = [], I = [], v = new T.Vector3();
        c.width = cols * PW; c.height = rows * PH;
        const g = c.getContext("2d"), tex = CL.picture(keep(new T.CanvasTexture(c)));
        hung.forEach((r, i) => {
          /* Beside the heartbeat screen if the room has one, or over the end of the wall with the least standing in front of it */
          const wall = r.doorSide === "N" ? "S" : "N", bed = r.furniture.find((f) => f.kind === "bed"), screen = r.type === "cardio" ? (bed ? (bed.x0 + bed.x1) / 2 : (r.x0 + r.x1) / 2) : null;
          const tall = (x) => r.furniture.concat(extra.get(r).map(([ex, ey]) => ({ wall: ey === (wall === "N" ? r.y0 : r.y1) ? wall : "", x0: ex, x1: ex }))).filter((f) => f.wall === wall && x >= f.x0 - 0.6 && x <= f.x1 + 0.6).length;
          const x = Array.from({ length: Math.max(1, r.x1 - r.x0 - 1) }, (_, k) => r.x0 + 1 + k).sort((a, b) => (screen === null ? tall(a) - tall(b) : Math.abs(b - screen) - Math.abs(a - screen)) || a - b)[0];
          const at = onWall(r, x, "poster"), cx = i % cols, cy = Math.floor(i / cols), k = P.length / 3;
          [[-0.6, 0.4, 0, 0], [0.6, 0.4, 1, 0], [-0.6, -0.4, 0, 1], [0.6, -0.4, 1, 1]].forEach(([px, py, u, w]) => { v.set(px, py, 0).applyMatrix4(at); P.push(v.x, v.y, v.z); N.push(0, 1, 0); UV.push((cx + u) / cols, 1 - (cy + w) / rows); });
          I.push(k, k + 2, k + 1, k + 2, k + 3, k + 1);
          posters[r.type] = (told) => { g.save(); g.translate(cx * PW, cy * PH); g.clearRect(0, 0, PW, PH); CL.poster(r.type, g, PW, PH, told); g.restore(); tex.needsUpdate = true; };
          posters[r.type](false);
        });
        if (hung.length) {
          const geo = keep(new T.BufferGeometry());
          geo.setAttribute("position", new T.Float32BufferAttribute(P, 3)); geo.setAttribute("normal", new T.Float32BufferAttribute(N, 3)); geo.setAttribute("uv", new T.Float32BufferAttribute(UV, 2)); geo.setIndex(I);
          scene.add(new T.Mesh(geo, keep(new T.MeshBasicMaterial({ map: tex, transparent: true }))));
        } }
      still3(new T.Mesh(keep(stands.geo()), matte({ vertexColors: true })));
      /* Fish in the waiting area's tank, and water falling in the garden fountain. Each is one batch. */
      const ballGeo = keep(new T.SphereGeometry(0.5, 14, 10)), col = new T.Color();
      const spots = (count, color) => { const im = new T.InstancedMesh(ballGeo, matte({ color }), Math.max(1, count)); im.count = count; im.frustumCulled = false; scene.add(im); return im; };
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
        if (!first) renderer.render(scene, camera);   // a new size empties the canvas, so draw again right away or it would blink
      };
      const ro = "ResizeObserver" in window ? new ResizeObserver(size) : null;
      if (ro) ro.observe(el);
      window.addEventListener("resize", size);

      const camAt = new T.Vector3(player.x, 0, player.z), camOff = new T.Vector3(0, 14.5, 9.6), want = new T.Vector3(), wantOff = new T.Vector3();
      const calm = KIT.reducedMotion();
      let slow = 0, frames = -120, first = true;   // getting everything ready takes a moment, so the first two seconds do not count
      el.append(canvas);

      /* A small picture of a character's head, drawn from the same 3D model, for the speech bubble */
      const pScene = new T.Scene(), pCam = new T.PerspectiveCamera(23, 1, 0.5, 20), pTarget = keep(new T.WebGLRenderTarget(160, 160));
      pTarget.texture.encoding = T.sRGBEncoding;
      { const hemi = scene.children.find((c) => c.isHemisphereLight), l = new T.DirectionalLight(sun.color, sun.intensity); l.position.set(-3, 5, 6); pScene.add(hemi.clone(), l); }   // the same light as the clinic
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
            v.wait.visible = g.state === "wait" && mode !== "task"; v.ok.visible = g.state === "seated";
            v.wait.position.set(g.x, 2.35 + (calm ? 0 : Math.sin(clock * 3) * 0.12), g.z); v.ok.position.set(g.x, 2.35, g.z);
            if (g.hop > 0) { g.hop = Math.max(0, g.hop - dt); v.p.body.position.y = (v.p.baseY || 0) + (calm || v.p.seated || v.p.calm ? 0 : Math.abs(Math.sin(g.hop * 9)) * 0.3); v.p.arms[0].rotation.z = -2.4; v.p.arms[1].rotation.z = 2.4; }
            else if (g.state === "seated") { v.p.body.position.y = v.p.baseY || 0; v.p.arms[0].rotation.z = 0; v.p.arms[1].rotation.z = 2.6 + Math.sin(clock * 6) * 0.3; }
          });
          /* Play each person's animation (kk-people.js) */
          if (me.tick) me.tick(dt);
          patients.forEach((r) => { if (r.view.p.tick && r.view.p.g.visible) r.view.p.tick(dt); });
          guests.forEach((g) => { if (g.view.p.tick && g.view.p.g.visible) g.view.p.tick(dt); });
          moveLife(dt);
          hintLine(clinic.plan === "afternoon" ? beaconRoom : null);
          star.visible = !!beaconRoom && mode !== "task";
          if (beaconRoom) star.position.set((beaconRoom.door.x0 + beaconRoom.door.x1 + 1) / 2, 3.1 + (calm ? 0 : Math.sin(clock * 4) * 0.15), beaconRoom.door.y0 + 0.5);
          if (ring.visible) { ringT -= dt * 1.2; ring.material.opacity = Math.max(0, ringT); ring.scale.setScalar(1 + (1 - ringT) * 0.6); if (ringT <= 0 || !path) ring.visible = false; }
          /* Camera follows the player and moves in close during a patient's task. It steps to one side when the player would hide the patient. */
          if (mode === "task" && focus) { want.set((player.x + focus.x) / 2, 0.75, (player.z + focus.z) / 2); wantOff.set(player.z > focus.z + 0.4 && Math.abs(player.x - focus.x) < 0.7 ? 2.6 : 0, 4.3, 4.6); }
          else { want.set(player.x, 0, player.z - 0.8); wantOff.set(0, 14.5, 9.6); }
          if (KIT.crCam) { want.set(KIT.crCam.at[0], KIT.crCam.at[2] || 0, KIT.crCam.at[1]); wantOff.set(KIT.crCam.off[2] || 0, KIT.crCam.off[0], KIT.crCam.off[1]); }
          signs.forEach((q) => { q.sp.visible = mode !== "task" && q.show(); });
          patients.forEach((r) => { r.view.wait.visible = mode !== "task" && !r.done; });   // no markers over the problem
          const k = first || calm ? 1 : 1 - Math.exp(-dt * 4.5);
          first = false;
          camAt.lerp(want, k); camOff.lerp(wantOff, k);
          camera.position.copy(camAt).add(camOff);
          camera.lookAt(camAt);
          clay.wind.value += dt;
          /* People out of view are not drawn or moved */
          camera.updateMatrixWorld();
          inView.setFromProjectionMatrix(eye.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
          leans.forEach(([sh, g]) => { near.center.copy(g.position).y += 0.8; g.visible = inView.intersectsSphere(near); sh.rotation.y = -sh.lean - g.rotation.y; });
          if (!shaded) { shaded = true; renderer.compile(scene, camera); renderer.render(scene, camera); CL.shade(W, H); }   // get every material and the ground's shadows ready now, so nothing stops the picture later
          renderer.render(scene, camera);
          /* Slow device? Draw a softer picture so the game stays smooth. */
          if (++frames > 0) slow += dt;
          if (frames === 90) { if (slow / frames > 0.0205 && ratio > 0.6) { ratio = Math.max(0.6, ratio * 0.88); renderer.setPixelRatio(ratio); size(); } slow = 0; frames = 0; }
        },
        size, addGuest,
        /* A department's own poster goes up once its patient is there */
        tell(room) { if (posters[room.type]) posters[room.type](true); },
        destroy() {
          if (ro) ro.disconnect();
          window.removeEventListener("resize", size);
          trash.forEach((x) => x.dispose && x.dispose());
          renderer.dispose();
          if (renderer.forceContextLoss) renderer.forceContextLoss();
        },
        info: () => Object.assign({ ratio }, renderer.info.render),
        /* How long one picture takes to draw, in thousandths of a second, waiting until it is truly finished. For speed tests. sharp is how sharp to draw it. */
        work(sharp) {
          slow = frames = 0;   // this extra work must not make the picture softer
          const gl = renderer.getContext(), px = new Uint8Array(4), go = () => { const t = performance.now(); renderer.render(scene, camera); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); return performance.now() - t; };
          if (!sharp) { gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); return go(); }
          renderer.setPixelRatio(sharp); size(); go(); const n = go(); renderer.setPixelRatio(ratio); size(); return n;
        }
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
      /* Show or hide the word root pictures over the department doors. The Expert level hides them with the chart, or they would give the answer away. */
      rootPics(on) { rootPics = !!on; },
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
      seat(room) { room.done = true; beaconRoom = null; if (gl) gl.tell(room); if (guest) { guest.state = "seated"; guest.moving = false; guest.hop = 1.4; guest = null; } },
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
      work: (sharp) => (gl ? gl.work(sharp) : 0),
      destroy() {
        dead = true; cancelAnimationFrame(raf);
        document.removeEventListener("keydown", onKey); document.removeEventListener("keyup", onKey); window.removeEventListener("blur", clearKeys);
        if (gl) gl.destroy();
      }
    };
    return api;
  };
})();
