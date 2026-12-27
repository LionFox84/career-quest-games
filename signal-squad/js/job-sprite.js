/* Job 2: Sprite Studio. Line symmetry (Math 4.G.A.3) and number patterns (Math 4.OA.C.5).
   Round 1 mirrors half a sprite, round 2 counts lines of symmetry, round 3 finds the next number in an animation. */
(function () {
  const { h, s, t, art } = KIT;
  KIT.jobs = KIT.jobs || {};
  const AD = KIT.ssAdapt;
  const COLORS = ["#43C59E", "#7CC4FF", "#FF8FA3", "#FFB347", "#B39DDB"];

  /* ---------- Lines of symmetry ---------- */
  /* Shapes by level. Counts are worked out in code (see count), never typed in by hand. */
  const SHAPES = [
    [["11111", "00100", "00100", "00100", "00100"], ["01010", "11111", "11111", "01110", "00100"], ["00100", "01110", "11111", "00100", "00100"],
     ["1001", "1001", "1001", "1111"], ["10001", "10001", "11111", "10001", "10001"], ["111", "111", "111", "111", "111"]],
    [["100", "100", "100", "100", "111"], ["1111", "1000", "1110", "1000", "1000"], ["10001", "10001", "11111", "10001", "10001"],
     ["11111", "10001", "11111"], ["1001", "1001", "1001", "1111"], ["01010", "11111", "11111", "01110", "00100"]],
    [["00100", "00100", "11111", "00100", "00100"], ["1111", "1001", "1001", "1111"], ["1111", "0010", "0100", "1111"],
     ["10001", "01010", "00100", "01010", "10001"], ["00100", "01110", "11111", "01110", "00100"], ["11111", "10001", "11111"]],
    [["1000", "1100", "1110", "1111"], ["10000", "10000", "10000", "10000", "11111"], ["0100", "0111", "1110", "0010"],
     ["100", "010", "001"], ["1111", "0010", "0100", "1111"], ["110011", "110011", "001100", "001100", "110011", "110011"]]
  ];
  /* Which of the 4 mirror lines work: up-down (v), side-to-side (h), and the two corner-to-corner lines (d1, d2) */
  function lines(rows) {
    const H = rows.length, W = rows[0].length, on = (r, c) => rows[r][c] === "1";
    const all = (fn) => { for (let r = 0; r < H; r++) for (let c = 0; c < W; c++) if (on(r, c) !== fn(r, c)) return false; return true; };
    return {
      v: all((r, c) => on(r, W - 1 - c)),
      h: all((r, c) => on(H - 1 - r, c)),
      d1: W === H && all((r, c) => on(c, r)),
      d2: W === H && all((r, c) => on(W - 1 - c, H - 1 - r))
    };
  }
  const count = (rows) => Object.values(lines(rows)).filter(Boolean).length;
  /* Without a place, the shape is a small picture for the coach's help. With one, it is on the studio's monitor. */
  function drawShape(svg, rows, color, place) {
    const grid = art.pixelGrid(rows[0].length, rows.length, place || { x: 190, y: 90, w: 420, h: 380 }, { color: color || "#B39DDB" });
    grid.load(rows);
    svg.append(grid.g);
    return grid;
  }
  function drawLines(svg, grid, rows) {
    const L = lines(rows), f = grid.f, x0 = f.X(0), x1 = f.X(grid.W), y0 = f.Y(0), y1 = f.Y(grid.H), mx = (x0 + x1) / 2, my = (y0 + y1) / 2, e = 26;
    const ln = (a, b, c, d) => svg.append(s("line", { x1: a, y1: b, x2: c, y2: d, class: "sym-line" }));
    if (L.v) ln(mx, y0 - e, mx, y1 + e);
    if (L.h) ln(x0 - e, my, x1 + e, my);
    if (L.d1) ln(x0 - e, y0 - e, x1 + e, y1 + e);
    if (L.d2) ln(x1 + e, y0 - e, x0 - e, y1 + e);
  }
  /* The monitor in the game studio: a dark screen with a bar of words across the top. b is the whole screen.
     Words with two sentences go on two lines. */
  function monitor(svg, b, words, o) {
    const B = KIT.ssBoard, say = words ? words.split(/(?<=\.) /) : [], bar = say.length > 1 ? 84 : 56;
    svg.append(B.screen(b), s("rect", { x: b.x, y: b.y, width: b.w, height: bar, fill: "#3B3578" }));
    say.forEach((line, i) => svg.append(B.say(b.x + b.w / 2, b.y + (say.length > 1 ? 35 + i * 34 : 38), line, Object.assign({ "font-size": 28 }, o))));
    KIT.ssRoom(svg, "studio", b);
  }
  const SHAPE_AT = { x: 232, y: 96, w: 460, h: 420 }, SHAPE_SCREEN = { x: 0, y: 0, w: 736, h: 556 };
  /* Round 2's screen: the shape on the right and the fold line buttons on the left */
  function shapeScreen(svg, rows, color) {
    monitor(svg, SHAPE_SCREEN);
    const grid = drawShape(svg, rows, color, SHAPE_AT);
    return { grid, tools: foldTools(svg, grid) };
  }

  /* Does a line of symmetry of this shape cut through squares (not along a grid line)? Up-down and side-to-side lines do
     when the shape is an odd number of squares across, and corner-to-corner lines always do. */
  const cuts = (rows) => { const L = lines(rows); return (L.v && rows[0].length % 2 === 1) || (L.h && rows.length % 2 === 1) || L.d1 || L.d2; };

  /* The four fold lines a student can try, as [x1, y1, x2, y2] on the stage */
  function foldLine(grid, k) {
    const f = grid.f, x0 = f.X(0), x1 = f.X(grid.W), y0 = f.Y(0), y1 = f.Y(grid.H), mx = (x0 + x1) / 2, my = (y0 + y1) / 2, e = 26;
    return { v: [mx, y0 - e, mx, y1 + e], h: [x0 - e, my, x1 + e, my], d1: [x0 - e, y0 - e, x1 + e, y1 + e], d2: [x1 + e, y0 - e, x0 - e, y1 + e] }[k];
  }
  const FOLDS = ["v", "h", "d1", "d2"];
  /* "Try a fold line" buttons beside the shape. Tapping one draws that dashed line across the shape, so students see
     that a line can cut through squares. It never says whether the halves match: that is the student's job. */
  function foldTools(svg, grid) {
    const layer = s("g", { class: "try-lines" }), tools = s("g", { class: "fold-tools" });
    const shown = {};
    const words = t("sp2_try");
    tools.append(s("path", { d: "M196 56V556", stroke: "#3B3578", "stroke-width": 6 }), KIT.ssBoard.say(22, 38, words, { "text-anchor": "start", "font-size": 32, fill: "#FFD84A" }));
    FOLDS.forEach((k, i) => {
      const y = 76 + i * 118, c = [98, y + 52];
      const mark = { v: [c[0], c[1] - 36, c[0], c[1] + 36], h: [c[0] - 36, c[1], c[0] + 36, c[1]], d1: [c[0] - 30, c[1] - 30, c[0] + 30, c[1] + 30], d2: [c[0] + 30, c[1] - 30, c[0] - 30, c[1] + 30] }[k];
      const btn = s("g", { class: "fold-btn", "aria-pressed": "false" },
        s("rect", { x: 34, y, width: 128, height: 104, rx: 8 }),
        s("rect", { x: c[0] - 23, y: c[1] - 23, width: 46, height: 46, rx: 3, class: "fold-ico" }),
        s("line", { x1: mark[0], y1: mark[1], x2: mark[2], y2: mark[3], class: "fold-mark" }));
      const toggle = () => {
        if (shown[k]) { shown[k].remove(); shown[k] = null; KIT.sfx.tap(); }
        else { const [a, b, c2, d] = foldLine(grid, k); shown[k] = s("line", { x1: a, y1: b, x2: c2, y2: d, class: "try-line" }); layer.append(shown[k]); KIT.sfx.pop(); }
        btn.setAttribute("aria-pressed", String(!!shown[k]));
      };
      btn.addEventListener("click", toggle);
      KIT.keyActivate(btn, t("fold_" + k), toggle);
      tools.append(btn);
    });
    svg.append(layer, tools);
    /* After the answer the buttons stay as they are but can't be used, so the screen keeps its shape */
    return { clear() { layer.remove(); tools.classList.add("off"); tools.querySelectorAll(".fold-btn").forEach((b) => { b.removeAttribute("tabindex"); b.setAttribute("aria-pressed", "false"); b.setAttribute("aria-disabled", "true"); }); } };
  }

  /* A small shape for the coach's worked example: its lines of symmetry drawn on it, or (for "try one together")
     all four fold lines to test. Every one of these has a line that cuts through squares. */
  const EX_SHAPES = [["11111", "00100", "00100", "00100", "00100"], ["10001", "10001", "11111", "10001", "10001"], ["010", "111", "010"], ["00100", "01110", "11111", "00100", "00100"]];
  function symExample() {
    const rows = EX_SHAPES[Math.floor(Math.random() * EX_SHAPES.length)];
    const pic = (solved) => {
      const svg = s("svg", { viewBox: "150 50 500 460", class: "ex-pic", "aria-hidden": "true" });
      const grid = drawShape(svg, rows);
      if (solved) drawLines(svg, grid, rows);
      else FOLDS.forEach((k) => { const [a, b, c, d] = foldLine(grid, k); svg.append(s("line", { x1: a, y1: b, x2: c, y2: d, class: "try-line" })); });
      return svg.outerHTML;
    };
    return { q: "", answer: count(rows), unit: t("u_lines"), steps: (a) => pic(a.indexOf("?") < 0) + t("ex_sym_steps", { n: a }) };
  }
  KIT.ssSym = { SHAPES, lines, count, cuts, screen: shapeScreen, drawLines, example: symExample };
  KIT.ssMonitor = monitor;

  /* ---------- Animation patterns ---------- */
  /* R gives random numbers; lv is 0 to 2. Returns the numbers shown, the frame asked for, and the rule. */
  function makePattern(R, lv) {
    let a, k, rule, seq = [], ask = 5;
    if (lv <= 0) { a = R.int(1, 9); k = R.int(2, 5); rule = "add"; }
    else if (lv === 1) {
      if (R.next() < 0.5) { a = R.int(3, 20); k = R.int(6, 12); rule = "add"; }
      else { k = R.int(3, 9); a = R.int(50, 95); rule = "sub"; }
    } else if (lv === 2) {
      if (R.next() < 0.5) { a = R.int(2, 6); k = 2; rule = "dbl"; }
      else { a = R.int(12, 40); k = R.int(11, 25); rule = "add"; }
    } else {
      ask = 6;
      if (R.next() < 0.5) { a = R.int(5, 30); k = R.int(6, 15); rule = "add"; }
      else { k = R.int(6, 12); a = R.int(80, 120); rule = "sub"; }
    }
    const step = (x) => rule === "add" ? x + k : rule === "sub" ? x - k : x * 2;
    let x = a;
    for (let i = 0; i < ask; i++) { seq.push(x); x = step(x); }
    return { seq, shown: 4, ask, answer: seq[ask - 1], rule, k, last: seq[3], next: seq[4] };
  }
  function drawPattern(svg, p, color) {
    const n = p.ask, w = n > 5 ? 136 : 160, W = n * w + 40, x0 = 20, y = 104, B = KIT.ssBoard;
    KIT.ssMonitor(svg, { x: 0, y: 0, w: W, h: 420 }, t("pt_strip"));
    /* the film: a dark strip with holes along both edges */
    svg.append(s("rect", { x: 0, y: y - 34, width: W, height: 336, fill: "#0F1430" }));
    let holes = ""; for (let x = 12; x < W - 12; x += 32) holes += `M${x} ${y - 24}h14v14h-14ZM${x} ${y + 278}h14v14h-14Z`;
    svg.append(s("path", { d: holes, fill: "#5A6299", "shape-rendering": "crispEdges" }));
    const cells = [];
    for (let i = 0; i < n; i++) {
      const cx = x0 + i * w + w / 2, known = i < p.shown, isAsk = i === n - 1;
      const g = s("g", {},
        s("rect", { x: cx - w / 2 + 5, y, width: w - 10, height: 216, rx: 4, fill: isAsk ? "#4B3A96" : "#2C3568", stroke: isAsk ? "#FFD84A" : "#5A6299", "stroke-width": isAsk ? 6 : 4 }),
        s("rect", { x: cx - w / 2 + 12, y: y + 122, width: w - 24, height: 5, fill: isAsk ? "#6C5AC0" : "#46508E" }),
        B.say(cx, y + 256, t("pt_frame", { n: i + 1 }), { "font-size": Math.min(26, w / (t("pt_frame", { n: 1 }).length * 0.6)), fill: "#C5CEFF" }));
      /* every second frame is the other pose, a little higher, so the strip looks like it moves */
      const size = w * 0.6, sprite = art.critter(cx, y + 122 - size / 2 - (known && i % 2 ? 12 : 0), size, known ? color || "#43C59E" : "#6A6FA8", i % 2 === 1);
      const num = B.say(cx, y + 186, known ? p.seq[i] : isAsk ? "?" : "…", { "font-size": 50, fill: isAsk ? "#FFD84A" : "#FFFFFF" });
      g.append(sprite, num);
      svg.append(g);
      cells.push({ num });
    }
    return { fill() { cells.forEach((c, i) => (c.num.textContent = p.seq[i])); } };
  }
  const patternVars = (p) => ({ a: p.seq[0], b: p.seq[1], c: p.seq[2], d: p.seq[3], k: p.k, n: p.answer, next: p.next, f: p.ask, rule: t("pt_rule_" + p.rule, { k: p.k }) });
  /* A simple pattern in words, for the coach's worked example */
  function patternExample() {
    const p = makePattern(KIT.ssRand, 0), v = patternVars(p);
    return KIT.example(t("sp3_prompt", v), "sp3_reveal", v, "n", p.answer);
  }
  /* Half a sprite on the monitor, with the mirror line and its name. flat: the line goes side to side. */
  KIT.ssMirror = {
    at: { x: 60, y: 90, w: 640, h: 440 },
    draw(svg, grid, flat) {
      const f = grid.f, mx = f.X(grid.W / 2), my = f.Y(grid.H / 2), gw = grid.W * f.u, w = Math.max(gw + 120, 620);
      monitor(svg, { x: 380 - w / 2, y: 0, w, h: f.Y(grid.H) + 40 }, t("sp_mirror_line"), { fill: "#FFC46B", "font-size": 34 });
      svg.append(grid.g, flat ? s("line", { x1: f.X(0) - 36, y1: my, x2: f.X(grid.W) + 36, y2: my, class: "sym-line" }) : s("line", { x1: mx, y1: 62, x2: mx, y2: f.Y(grid.H) + 28, class: "sym-line" }));
    }
  };
  KIT.ssPattern = { make: makePattern, draw: drawPattern, vars: patternVars, example: patternExample };

  /* ---------- The job ---------- */
  KIT.jobs.sprite = function (mount) {
    const STD = ["4GA3", "4OAC5"];
    const sh = KIT.JobShell({ id: "sprite", title: t("job_sprite"), rounds: 3, standards: ["4GA3"], allStandards: STD });
    mount(sh.root);
    const R = KIT.ssRand;
    const stars = [0, 0, 0];
    const color = R.pick(COLORS);
    [round1, round2, round3][KIT.demoRound || 0](); KIT.demoRound = 0; // demo mode can start on any round

    /* Round 1: paint the mirror half */
    function round1() {
      AD.round(sh, "sprite", 0); sh.clearStage(); sh.setStandards(["4GA3"]);
      const lv = AD.level("sprite");
      const [W, H] = [[4, 4], [6, 5], [8, 6], [8, 8]][lv];
      const flat = lv === 3;                       // top level: the mirror line goes side to side
      const given = (r, c) => flat ? r < H / 2 : c < W / 2;
      const twin = (r, c) => flat ? [H - 1 - r, c] : [r, W - 1 - c];
      const grid = art.pixelGrid(W, H, KIT.ssMirror.at, { color });
      // Random half sprite: about half the pixels on, and something touching the mirror line
      let tries = 0, n, edge;
      do {
        n = 0; edge = 0;
        grid.each((r, c) => { if (given(r, c)) { const v = Math.random() < 0.5; grid.set(r, c, v); if (v) { n++; if (flat ? r === H / 2 - 1 : c === W / 2 - 1) edge++; } } });
      } while (++tries < 60 && (n < (W * H) / 2 * 0.4 || n > (W * H) / 2 * 0.65 || edge < 2));
      const f = grid.f;
      KIT.ssMirror.draw(sh.svg, grid, flat);
      const paint = KIT.ssPaint(sh, grid, (r, c) => !given(r, c), (r, c) => t("px_label", { r: r + 1, c: c + 1 }));
      const wrongCells = () => { const bad = []; grid.each((r, c, el) => { el.classList.remove("wrong"); if (!given(r, c)) { const [tr, tc] = twin(r, c); if (grid.get(r, c) !== grid.get(tr, tc)) bad.push(el); } }); return bad; };
      sh.setPrompt(t(flat ? "sp1_prompt_flat" : "sp1_prompt"));
      sh.setWork(AD.checker(sh, "sprite", {
        ready: () => { let any = false; grid.each((r, c) => { if (!given(r, c) && grid.get(r, c)) any = true; }); return any ? "" : t("sp1_none"); },
        check: (wrong) => {
          const bad = wrongCells();
          if (!bad.length) return true;
          if (wrong) bad.forEach((el) => el.classList.add("wrong"));
          return t(wrong ? "sp1_h2" : "sp1_h1", { k: bad.length });
        },
        reveal: () => { grid.each((r, c) => { if (!given(r, c)) { const [tr, tc] = twin(r, c); grid.set(r, c, grid.get(tr, tc)); } }); wrongCells(); return t("sp1_reveal"); },
        good: t("sp1_good"),
        done: (star) => { paint.lock(); stars[0] = sh.star(0, star); setTimeout(() => sh.nextButton(t("next"), round2), 800); }
      }));
    }

    /* Round 2: how many lines of symmetry?
       At Starter and Apprentice it opens with a short demo: a fold line that cuts through the middle of squares, and one
       half folding over onto the other. The shape that follows always has a line like that, because a playtester
       thought a line of symmetry had to follow the grid lines. */
    function round2() {
      AD.round(sh, "sprite", 1); sh.clearStage(); sh.setStandards(["4GA3"]);
      const lv = AD.level("sprite");
      if (lv > 1) { ask(R.pick(SHAPES[lv])); return; }
      const rows = ["11111", "00100", "00100", "00100", "00100"];
      monitor(sh.svg, SHAPE_SCREEN, t("sp2_demo_note"), { fill: "#FFC46B" });
      const grid = drawShape(sh.svg, rows, color, { x: 138, y: 122, w: 460, h: 400 }), f = grid.f, mx = (f.X(0) + f.X(grid.W)) / 2;
      /* The left half, as a see-through copy that folds over the line onto the right half */
      const fold = s("g", { class: "fold-half", style: `transform-origin:${mx}px 0` });
      grid.each((r, c) => { if (grid.get(r, c) && f.X(c) < mx) fold.append(s("rect", { x: f.X(c) + 2, y: f.Y(r) + 2, width: Math.min(f.X(c + 1), mx) - f.X(c) - 2, height: f.u - 4 })); });
      const [a, b, c2, d] = [mx, f.Y(0) - 26, mx, f.Y(grid.H) + 26];
      sh.svg.append(fold, s("line", { x1: a, y1: b, x2: c2, y2: d, class: "sym-line fold-in" }));
      sh.setPrompt(t("sp2_demo"));
      const cutting = SHAPES[lv].filter(cuts);
      sh.nextButton(t("sp2_demo_ok"), () => { sh.clearStage(); ask(R.pick(cutting.length ? cutting : SHAPES[lv])); });
    }
    function ask(rows) {
      const n = count(rows);
      const { grid, tools } = shapeScreen(sh.svg, rows, color);
      sh.setPrompt(t("sp2_prompt"));
      AD.ask(sh, "sprite", {
        unit: t("u_lines"), answer: n, hints: [t("sp2_h1"), t("sp2_h2")], reveal: t(n ? "sp2_reveal" : "sp2_reveal0", { n }), good: t(n ? "sp2_good" : "sp2_good0", { n }),
        example: symExample,
        done: (star) => { stars[1] = sh.star(1, star); tools.clear(); drawLines(sh.svg, grid, rows); setTimeout(() => sh.nextButton(t("next"), round3), 800); }
      });
    }

    /* Round 3: the animation follows a rule. What comes next? */
    function round3() {
      AD.round(sh, "sprite", 2); sh.clearStage(); sh.setStandards(["4OAC5"]);
      const p = makePattern(R, AD.level("sprite")), v = patternVars(p);
      const strip = drawPattern(sh.svg, p, color);
      sh.setPrompt(t(p.ask === 6 ? "sp3_prompt_skip" : "sp3_prompt", v));
      AD.ask(sh, "sprite", {
        answer: p.answer, hints: [t("sp3_h1", v), t(p.ask === 6 ? "sp3_h2_skip" : "sp3_h2", v)], reveal: t(p.ask === 6 ? "sp3_reveal_skip" : "sp3_reveal", v), good: t("sp3_good", v),
        example: patternExample,
        done: (star) => {
          stars[2] = sh.star(2, star); strip.fill();
          setTimeout(() => sh.nextButton(t("continue"), () => sh.finish({ stars, unlocks: ["gameart", "ux"], msg: t("sp_done_msg") })), 800);
        }
      });
    }
  };
})();
