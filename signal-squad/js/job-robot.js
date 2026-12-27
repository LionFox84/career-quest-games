/* Job 3: Robot Run. Write code, test it, find the bug, and fix it (Science 3-5-ETS1-3),
   then plan the battery with a multi-step problem (Math 4.OA.A.3).
   The level (KIT.ssAdapt) sets the size of the floor and how many walls are in the way. */
(function () {
  const { h, s, t, sfx, art } = KIT;
  KIT.jobs = KIT.jobs || {};
  const AD = KIT.ssAdapt;
  const DIRS = { U: [0, -1], D: [0, 1], L: [-1, 0], R: [1, 0] };
  const ARROW = { U: "↑", D: "↓", L: "←", R: "→" };
  const ORDER = ["U", "L", "R", "D"];
  const CFG = [
    { W: 4, H: 3, walls: 2, min: 3, max: 4, turns: 1 },
    { W: 5, H: 4, walls: 4, min: 4, max: 6, turns: 1 },
    { W: 6, H: 4, walls: 6, min: 6, max: 8, turns: 2 },
    { W: 6, H: 5, walls: 9, min: 8, max: 11, turns: 2 }
  ];
  const key = (x, y) => x + "," + y;

  /* Shortest route with a breadth-first search. Returns a list of directions, or null. */
  function solve(m) {
    const seen = { [key(...m.start)]: true }, q = [[m.start[0], m.start[1], []]];
    while (q.length) {
      const [x, y, path] = q.shift();
      if (x === m.goal[0] && y === m.goal[1]) return path;
      for (const d of ORDER) {
        const nx = x + DIRS[d][0], ny = y + DIRS[d][1], k = key(nx, ny);
        if (nx < 0 || ny < 0 || nx >= m.W || ny >= m.H || m.walls[k] || seen[k]) continue;
        seen[k] = true; q.push([nx, ny, path.concat(d)]);
      }
    }
    return null;
  }
  const turns = (p) => p.reduce((n, d, i) => n + (i && d !== p[i - 1] ? 1 : 0), 0);

  function makeMaze(R, lv) {
    const c = CFG[Math.max(0, Math.min(CFG.length - 1, lv))];
    let backup = null;
    for (let i = 0; i < 400; i++) {
      const m = { W: c.W, H: c.H, walls: {}, start: [R.int(0, c.W - 1), R.int(0, c.H - 1)], goal: [R.int(0, c.W - 1), R.int(0, c.H - 1)] };
      if (m.start[0] === m.goal[0] && m.start[1] === m.goal[1]) continue;
      let placed = 0, guard = 0;
      while (placed < c.walls && guard++ < 80) {
        const x = R.int(0, c.W - 1), y = R.int(0, c.H - 1), k = key(x, y);
        if (m.walls[k] || k === key(...m.start) || k === key(...m.goal)) continue;
        m.walls[k] = true; placed++;
      }
      m.path = solve(m);
      if (!m.path) continue;
      if (!backup || Math.abs(m.path.length - c.min) < Math.abs(backup.path.length - c.min)) backup = m;
      if (m.path.length >= c.min && m.path.length <= c.max && turns(m.path) >= c.turns) return m;
    }
    return backup;
  }

  /* Run a program. Returns the squares visited and how it ended: "goal", "crash", or "short". */
  function run(m, prog) {
    let [x, y] = m.start;
    const steps = [];
    for (let i = 0; i < prog.length; i++) {
      const nx = x + DIRS[prog[i]][0], ny = y + DIRS[prog[i]][1];
      if (nx < 0 || ny < 0 || nx >= m.W || ny >= m.H || m.walls[key(nx, ny)]) return { steps, end: "crash", at: i, bump: DIRS[prog[i]] };
      x = nx; y = ny; steps.push([x, y]);
      if (x === m.goal[0] && y === m.goal[1]) return { steps, end: "goal", at: i };
    }
    return { steps, end: "short", at: prog.length - 1 };
  }

  /* The test floor, seen from above. strip: height of a dark window above it for words. */
  function drawMaze(svg, m, strip) {
    const top = strip || 0, minW = strip ? 600 : 0, W = Math.max(m.W * 100, minW), f = art.fit(m.W, m.H, { x: 0, y: top, w: W, h: m.H * 100 });
    const g = s("g", {}), b = { x: -12, y: -12, w: W + 24, h: top + m.H * 100 + 24 };
    g.append(KIT.ssBoard.screen(b, "#18204A"));
    for (let y = 0; y < m.H; y++) for (let x = 0; x < m.W; x++) {
      const wall = m.walls[key(x, y)], X = f.X(x), Y = f.Y(y), u = f.u;
      if (!wall) g.append(s("path", { d: `M${X + 3} ${Y + 3}h${u - 6}v${u - 6}h${6 - u}Z`, fill: (x + y) % 2 ? "#35437F" : "#3B4A8A" }), s("path", { d: `M${X + 3} ${Y + 3}h${u - 6}v5h${6 - u}ZM${X + 12} ${Y + 16}h6v6h-6ZM${X + u - 18} ${Y + 16}h6v6h-6ZM${X + 12} ${Y + u - 20}h6v6h-6ZM${X + u - 18} ${Y + u - 20}h6v6h-6Z`, fill: "#4C5CA2" }));
      /* a gray block: a light top, a darker front, and two bands */
      else g.append(s("path", { d: `M${X + 2} ${Y + 2}h${u - 4}v${u - 4}h${4 - u}Z`, fill: "#10163A" }), s("path", { d: `M${X + 5} ${Y + 5}h${u - 10}v${u * 0.62}h${10 - u}Z`, fill: "#C3CADB" }), s("path", { d: `M${X + 5} ${Y + 5 + u * 0.62}h${u - 10}v${u * 0.38 - 10}h${10 - u}Z`, fill: "#7F8AA8" }),
        s("path", { d: `M${X + 5} ${Y + 5}h${u - 10}v5h${10 - u}ZM${X + 5} ${Y + 5}h5v${u * 0.62}h-5Z`, fill: "#EEF1F8" }), s("path", { d: `M${X + 18} ${Y + 20}h${u - 36}v${u * 0.62 - 30}h${36 - u}Z`, fill: "#A5AEC6" }), s("path", { d: `M${X + 18} ${Y + 20}h${u - 36}v5h${36 - u}Z`, fill: "#8792B0" }), s("path", { d: `M${X + 14} ${Y + u * 0.76}h10v8h-10ZM${X + u - 24} ${Y + u * 0.76}h10v8h-10Z`, fill: "#5B6684" }));
    }
    g.setAttribute("shape-rendering", "crispEdges");
    const center = (p) => [f.X(p[0]) + f.u / 2, f.Y(p[1]) + f.u / 2];
    const goal = s("g", { transform: `translate(${center(m.goal).join(" ")})` }, art.chip(f.u * 0.9));
    const trail = s("polyline", { class: "bot-trail", fill: "none", points: "" });
    const inner = s("g", { class: "bot-in" }, KIT.ssPixBot(f.u * 0.92));
    const bot = s("g", { class: "bot-move" }, inner);
    g.append(trail, goal, bot);
    svg.append(g);
    KIT.ssRoom(svg, "lab", b);
    const api = {
      f, center,
      place(p, instant) { bot.classList.toggle("instant", !!instant); bot.setAttribute("transform", `translate(${center(p).join(" ")})`); },
      bonk(v) { inner.style.setProperty("--bx", v[0] * 14 + "px"); inner.style.setProperty("--by", v[1] * 14 + "px"); inner.classList.remove("bonk"); void inner.getBBox(); inner.classList.add("bonk"); },
      win() { goal.classList.add("got"); },
      route(path, cls) {
        let p = m.start.slice(); const pts = [center(p).join(",")];
        path.forEach((d) => { p = [p[0] + DIRS[d][0], p[1] + DIRS[d][1]]; pts.push(center(p).join(",")); });
        trail.setAttribute("points", pts.join(" ")); trail.setAttribute("class", "bot-trail " + (cls || ""));
      }
    };
    api.place(m.start, true);
    return api;
  }

  /* Battery problem: route length x power per move, taken from the battery */
  function makeBattery(R, lv) {
    const m = makeMaze(R, Math.min(lv, 2)), n = m.path.length;
    const round = lv >= 3;                               // top level: there and back
    const e = R.int(...[[2, 5], [3, 6], [6, 9], [4, 8]][Math.max(0, Math.min(3, lv))]);
    const moves = round ? n * 2 : n, cost = moves * e;
    const B = [50, 100, 150, 200, 250, 300].find((b) => b > cost + 5) || cost + 20;
    return { m, n, e, B, round, moves, cost, answer: B - cost, tell: lv <= 1 };
  }
  function drawBattery(svg, p) {
    const view = drawMaze(svg, p.m, 74), mid = Math.max(p.m.W * 100, 600) / 2;
    view.route(p.m.path, "plan");
    svg.append(art.label(mid - 150, 30, t("rb_battery", { b: p.B }), { size: 28, fill: "#C8F7C5" }), art.label(mid + 130, 30, t("rb_each", { e: p.e }), { size: 28, fill: "#FFF3C4" }));
    return view;
  }
  const batteryVars = (p) => ({ n: p.n, e: p.e, b: p.B, moves: p.moves, cost: p.cost, left: p.answer });
  /* A battery problem in words, for the coach's worked example */
  function batteryExample() {
    const n = KIT.ri(3, 6), e = KIT.ri(2, 5), cost = n * e, b = cost + KIT.ri(2, 9);
    return KIT.example(t("rb3_prompt", { n, e, b }), "rb3_reveal", { moves: n, e, cost, b }, "left", b - cost, { unit: t("u_power") });
  }
  KIT.ssBot = { makeMaze, drawMaze, run, makeBattery, drawBattery, batteryVars, batteryExample, ARROW };

  /* ---------- The job ---------- */
  KIT.jobs.robot = function (mount) {
    const STD = ["ETS1_3", "4OAA3"];
    const sh = KIT.JobShell({ id: "robot", title: t("job_robot"), rounds: 3, standards: ["ETS1_3"], allStandards: STD });
    mount(sh.root);
    const R = KIT.ssRand;
    const stars = [0, 0, 0];
    let onKey = null;
    const keyFn = (e) => onKey && onKey(e);
    document.addEventListener("keydown", keyFn);
    KIT.onLeave(() => document.removeEventListener("keydown", keyFn));
    let timer = null;
    KIT.onLeave(() => clearInterval(timer));
    [() => coding(false), () => coding(true), round3][KIT.demoRound || 0](); KIT.demoRound = 0; // demo mode can start on any round

    /* Rounds 1 and 2 share the code editor. debug = start with a program that has one bug. */
    function coding(debug) {
      AD.round(sh, "robot", debug ? 1 : 0); sh.clearStage(); sh.setStandards(["ETS1_3"]);
      const m = KIT.ssBot.makeMaze(R, AD.level("robot"));
      const cap = m.path.length + (debug ? 2 : 3);
      const view = drawMaze(sh.svg, m);
      let prog = [], sel = -1, busy = false, over = false, fails = 0, changed = !debug, bugAt = -1;

      if (debug) {
        // Swap one command so the program fails
        const spots = [];
        m.path.forEach((d, i) => ORDER.forEach((x) => { if (x !== d) spots.push([i, x]); }));
        for (let i = spots.length - 1; i > 0; i--) { const j = R.int(0, i); [spots[i], spots[j]] = [spots[j], spots[i]]; }
        const test = ([i, x]) => { const p = m.path.slice(); p[i] = x; return run(m, p); };
        // Best bug: the wrong step itself hits a wall, so the crash points right at it
        const bug = spots.find((b) => { const r = test(b); return r.end === "crash" && r.at === b[0]; }) || spots.find((b) => test(b).end !== "goal") || [0, m.path[0] === "U" ? "D" : "U"];
        prog = m.path.slice(); prog[bug[0]] = bug[1]; bugAt = bug[0];
      }

      /* Hints go in the coach's speech bubble, so the code and Run button never get pushed off a small screen */
      /* They also pop up over the floor, where the student is looking. miss: it was a failed run, not just a tip. */
      const say = (html, miss) => { sh.setFeedback(""); sh.setPrompt(html); KIT.announce(html); if (miss) KIT.streak.miss(); sh.guide(html, { kind: "hint" }); };
      const strip = h("div", { class: "prog", role: "list", "aria-label": t("rb_code") });
      const count = h("span", { class: "prog-count" });
      const runBtn = h("button", { type: "button", class: "btn primary big", onclick: go }, "▶ " + t("rb_run"));
      const dirBtn = (d) => h("button", { type: "button", class: "dir-btn d-" + d, "aria-label": t("dir_" + d), onclick: () => add(d) }, ARROW[d]);
      const pad = h("div", { class: "dpad" }, dirBtn("U"), dirBtn("L"), dirBtn("D"), dirBtn("R"),
        h("button", { type: "button", class: "dir-btn del", "aria-label": t("np_erase"), onclick: del }, "⌫"));
      const render = (now, bad) => {
        strip.replaceChildren(...prog.map((d, i) => h("button", { type: "button", role: "listitem", class: "cmd" + (i === sel ? " sel" : "") + (i === now ? " now" : "") + (i === bad ? " bad" : ""),
          "aria-label": t("rb_step", { n: i + 1, dir: t("dir_" + d) }), "aria-pressed": String(i === sel), onclick: () => { if (busy || over) return; sel = sel === i ? -1 : i; sfx.tap(); render(); } },
          h("i", {}, i + 1), ARROW[d])));
        if (!prog.length) strip.append(h("span", { class: "prog-empty" }, t("rb_empty")));
        count.textContent = t("rb_count", { n: prog.length, max: cap });
      };
      function add(d) {
        if (busy || over) return;
        if (sel >= 0) { prog[sel] = d; sel = -1; }
        else if (prog.length < cap) prog.push(d);
        else { sfx.bad(); say(t("rb_full", { max: cap })); return; }
        changed = true; sfx.tap(); render();
      }
      function del() {
        if (busy || over || !prog.length) return;
        prog.splice(sel >= 0 ? sel : prog.length - 1, 1); sel = -1; changed = true; sfx.tap(); render();
      }
      onKey = (e) => {
        if (e.target.closest && e.target.closest(".modal")) return;
        const d = { ArrowUp: "U", ArrowDown: "D", ArrowLeft: "L", ArrowRight: "R" }[e.key];
        if (d) { e.preventDefault(); add(d); } else if (e.key === "Backspace") { e.preventDefault(); del(); }
        else if (e.key === "Enter" && e.target.tagName !== "BUTTON") { e.preventDefault(); go(); }
      };

      /* Play the program one step at a time, then call then(result) */
      function animate(p, then) {
        busy = true; sel = -1; runBtn.disabled = true;
        const res = run(m, p);
        view.place(m.start, true); view.route([], "");
        let i = 0;
        clearInterval(timer);
        const tick = () => {
          if (i < res.steps.length) { view.place(res.steps[i]); view.route(p.slice(0, i + 1), "run"); render(i); sfx.step(i > 0 && p[i] !== p[i - 1]); i++; return; }
          clearInterval(timer);
          if (res.end === "crash") { render(-1, res.at); view.bonk(res.bump); sfx.bump(); }
          else render();
          if (res.end === "goal") { view.win(); sfx.arrive(); }
          setTimeout(() => { busy = false; runBtn.disabled = over; then(res); }, res.end === "crash" ? 500 : 250);
        };
        timer = setInterval(tick, 380);
        setTimeout(tick, 60);
      }

      function go() {
        if (busy || over) return;
        if (!prog.length) { sfx.bad(); say(t("rb_empty_hint")); return; }
        sh.setFeedback("");
        const free = debug && !changed;             // watching the buggy code fail is part of the job
        animate(prog, (res) => {
          if (res.end === "goal") return finish(fails ? "helped" : "first");
          if (free) { say(res.end === "crash" && res.at === bugAt ? t("rb2_see", { n: res.at + 1 }) : t("rb2_see_any")); changed = true; return; }
          fails++;
          if (fails >= 3) {
            over = true; prog = m.path.slice(); render(); pad.remove();
            sh.setFeedback(t(debug ? "rb2_reveal" : "rb1_reveal", { k: m.path.length }), "reveal");
            setTimeout(() => animate(prog, () => finish("shown")), 700);
            return;
          }
          const why = res.end === "crash" ? t("rb_crash", { n: res.at + 1 }) : t("rb_short");
          say("<b>" + why + "</b> " + t(fails >= 2 ? "rb_h2" : "rb_h1", { k: m.path.length }), true);
        });
      }

      function finish(result) {
        over = true; onKey = null; runBtn.disabled = true;
        const ok = result !== "shown";
        /* The coach's bubble goes back to the job, so an old hint does not stay beside the good news */
        if (ok) { sfx.good(); sh.setPrompt(t(debug ? "rb2_prompt" : "rb1_prompt")); sh.setFeedback(t(debug ? "rb2_good" : (prog.length <= m.path.length ? "rb1_good_best" : "rb1_good"), { n: prog.length, k: m.path.length }), "good"); }
        AD.report(sh, "robot", result);
        stars[debug ? 1 : 0] = sh.star(debug ? 1 : 0, ok);
        pad.remove();
        setTimeout(() => {
          const b = h("button", { type: "button", class: "btn primary big next", onclick: () => { sfx.tap(); debug ? round3() : coding(true); } }, t("next"));
          runBtn.replaceWith(b); b.focus();
        }, 800);
      }

      render();
      sh.setPrompt(t(debug ? "rb2_prompt" : "rb1_prompt"));
      sh.setWork(h("div", { class: "prog-box" }, h("div", { class: "prog-head" }, h("b", {}, t("rb_code")), count), strip), pad, runBtn);
    }

    /* Round 3: will the battery last? */
    function round3() {
      onKey = null;
      AD.round(sh, "robot", 2); sh.clearStage(); sh.setStandards(["4OAA3"]);
      const p = makeBattery(R, AD.level("robot")), v = batteryVars(p);
      const view = drawBattery(sh.svg, p);
      sh.setPrompt(t(p.round ? "rb3_prompt_round" : p.tell ? "rb3_prompt" : "rb3_prompt_count", v));
      AD.ask(sh, "robot", {
        unit: t("u_power"), answer: p.answer,
        hints: [t(p.round ? "rb3_h1_round" : "rb3_h1", v), t("rb3_h2", v)], reveal: t("rb3_reveal", v), good: t("rb3_good", v),
        example: batteryExample,
        done: (star) => {
          stars[2] = sh.star(2, star);
          let i = 0, pos = p.m.start.slice();
          timer = setInterval(() => {
            if (i >= p.m.path.length) { clearInterval(timer); view.win(); return; }
            const d = DIRS[p.m.path[i++]]; pos = [pos[0] + d[0], pos[1] + d[1]]; view.place(pos);
          }, 300);
          setTimeout(() => sh.nextButton(t("continue"), () => sh.finish({ stars, unlocks: ["robotics"], msg: t("rb_done_msg") })), 800);
        }
      });
    }
  };
})();
