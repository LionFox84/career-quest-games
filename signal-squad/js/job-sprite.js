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
  function drawShape(svg, rows, color) {
    const grid = art.pixelGrid(rows[0].length, rows.length, { x: 190, y: 90, w: 420, h: 380 }, { color: color || "#B39DDB" });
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
    tools.append(art.stageText(96, 118, t("sp2_try"), { "font-size": 17, fill: "#FFD23F" }));
    FOLDS.forEach((k, i) => {
      const y = 140 + i * 78, c = [96, y + 32];
      const mark = { v: [c[0], c[1] - 20, c[0], c[1] + 20], h: [c[0] - 20, c[1], c[0] + 20, c[1]], d1: [c[0] - 16, c[1] - 16, c[0] + 16, c[1] + 16], d2: [c[0] + 16, c[1] - 16, c[0] - 16, c[1] + 16] }[k];
      const btn = s("g", { class: "fold-btn", "aria-pressed": "false" },
        s("rect", { x: 60, y, width: 72, height: 64, rx: 14 }),
        s("rect", { x: c[0] - 13, y: c[1] - 13, width: 26, height: 26, rx: 4, class: "fold-ico" }),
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
    return { clear() { layer.remove(); tools.remove(); } };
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
  KIT.ssSym = { SHAPES, lines, count, cuts, drawShape, drawLines, foldTools, example: symExample };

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
    const n = p.ask, w = Math.min(140, 720 / n), x0 = 400 - (n * w) / 2, y = 190;
    svg.append(art.techBg(), s("rect", { x: x0 - 14, y: y - 34, width: n * w + 28, height: 250, rx: 16, fill: "#0F1730", stroke: "#5C6BC0", "stroke-width": 4 }));
    const cells = [];
    for (let i = 0; i < n; i++) {
      const cx = x0 + i * w + w / 2, known = i < p.shown, isAsk = i === n - 1;
      const g = s("g", {},
        s("rect", { x: cx - w / 2 + 6, y, width: w - 12, height: 120, rx: 10, fill: isAsk ? "#3A2F6B" : "#26325A", stroke: isAsk ? "#FFD23F" : "#3A4668", "stroke-width": 3 }),
        s("rect", { x: cx - w / 2 + 14, y: y - 22, width: 12, height: 10, rx: 2, fill: "#3A4668" }), s("rect", { x: cx + w / 2 - 26, y: y - 22, width: 12, height: 10, rx: 2, fill: "#3A4668" }),
        s("text", { x: cx, y: y + 150, "text-anchor": "middle", "font-size": 15, "font-weight": 800, fill: "#9FB0E8" }, t("pt_frame", { n: i + 1 })));
      const sprite = art.critter(cx, y + 48 - (known ? (i % 2) * 10 : 0), Math.min(56, w * 0.5), known ? color || "#43C59E" : "#4A5672");
      const num = s("text", { x: cx, y: y + 108, "text-anchor": "middle", "font-size": 30, "font-weight": 900, fill: isAsk ? "#FFD23F" : "#fff" }, known ? p.seq[i] : isAsk ? "?" : "…");
      g.append(sprite, num);
      svg.append(g);
      cells.push({ num });
    }
    svg.append(art.stageText(400, 100, t("pt_strip"), { "font-size": 24 }));
    return { fill() { cells.forEach((c, i) => (c.num.textContent = p.seq[i])); } };
  }
  const patternVars = (p) => ({ a: p.seq[0], b: p.seq[1], c: p.seq[2], d: p.seq[3], k: p.k, n: p.answer, next: p.next, f: p.ask, rule: t("pt_rule_" + p.rule, { k: p.k }) });
  /* A simple pattern in words, for the coach's worked example */
  function patternExample() {
    const p = makePattern(KIT.ssRand, 0), v = patternVars(p);
    return KIT.example(t("sp3_prompt", v), "sp3_reveal", v, "n", p.answer);
  }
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
      const grid = art.pixelGrid(W, H, { x: 150, y: 80, w: 500, h: 400 }, { color });
      // Random half sprite: about half the pixels on, and something touching the mirror line
      let tries = 0, n, edge;
      do {
        n = 0; edge = 0;
        grid.each((r, c) => { if (given(r, c)) { const v = Math.random() < 0.5; grid.set(r, c, v); if (v) { n++; if (flat ? r === H / 2 - 1 : c === W / 2 - 1) edge++; } } });
      } while (++tries < 60 && (n < (W * H) / 2 * 0.4 || n > (W * H) / 2 * 0.65 || edge < 2));
      const f = grid.f;
      const line = flat
        ? s("line", { x1: f.X(0) - 30, y1: f.Y(H / 2), x2: f.X(W) + 30, y2: f.Y(H / 2), class: "sym-line" })
        : s("line", { x1: f.X(W / 2), y1: f.Y(0) - 30, x2: f.X(W / 2), y2: f.Y(H) + 30, class: "sym-line" });
      sh.svg.append(art.techBg(), grid.g, line, art.stageText(400, 44, t("sp_mirror_line"), { "font-size": 20, fill: "#FFB347" }));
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
        done: (star) => { paint.lock(); stars[0] = star ? 1 : 0; setTimeout(() => sh.nextButton(t("next"), round2), 800); }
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
      sh.svg.append(art.techBg());
      const grid = drawShape(sh.svg, rows, color), f = grid.f, mx = (f.X(0) + f.X(grid.W)) / 2;
      /* The left half, as a see-through copy that folds over the line onto the right half */
      const fold = s("g", { class: "fold-half", style: `transform-origin:${mx}px 0` });
      grid.each((r, c) => { if (grid.get(r, c) && f.X(c) < mx) fold.append(s("rect", { x: f.X(c) + 2, y: f.Y(r) + 2, width: Math.min(f.X(c + 1), mx) - f.X(c) - 2, height: f.u - 4 })); });
      const [a, b, c2, d] = [mx, f.Y(0) - 26, mx, f.Y(grid.H) + 26];
      sh.svg.append(fold, s("line", { x1: a, y1: b, x2: c2, y2: d, class: "sym-line fold-in" }),
        art.stageText(400, 44, t("sp2_demo_note"), { "font-size": 20, fill: "#FFB347" }));
      sh.setPrompt(t("sp2_demo"));
      const cutting = SHAPES[lv].filter(cuts);
      sh.nextButton(t("sp2_demo_ok"), () => { sh.clearStage(); ask(R.pick(cutting.length ? cutting : SHAPES[lv])); });
    }
    function ask(rows) {
      const n = count(rows);
      sh.svg.append(art.techBg());
      const grid = drawShape(sh.svg, rows, color);
      const tools = foldTools(sh.svg, grid);
      sh.setPrompt(t("sp2_prompt"));
      AD.ask(sh, "sprite", {
        unit: t("u_lines"), answer: n, hints: [t("sp2_h1"), t("sp2_h2")], reveal: t(n ? "sp2_reveal" : "sp2_reveal0", { n }), good: t(n ? "sp2_good" : "sp2_good0", { n }),
        example: symExample,
        done: (star) => { stars[1] = star ? 1 : 0; tools.clear(); drawLines(sh.svg, grid, rows); setTimeout(() => sh.nextButton(t("next"), round3), 800); }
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
          stars[2] = star ? 1 : 0; strip.fill();
          setTimeout(() => sh.nextButton(t("continue"), () => sh.finish({ stars, unlocks: ["gameart", "ux"], msg: t("sp_done_msg") })), 800);
        }
      });
    }
  };
})();
