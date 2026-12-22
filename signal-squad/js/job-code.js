/* Job 1: Light Code. Send information with on/off patterns (Science 4-PS4-3).
   Round 1 reads a light code, round 2 sends one, round 3 turns a code into a picture.
   The level (KIT.ssAdapt) sets how many lights and how big the picture is. */
(function () {
  const { h, s, t, ri, sfx, art } = KIT;
  KIT.jobs = KIT.jobs || {};
  const AD = KIT.ssAdapt;
  const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
  const BITS = [3, 4, 5, 6];

  /* Pictures by level. Each row is that row's code: 1 = on, 0 = off. */
  const PICS = [
    [["heart", ["01010", "11111", "11111", "01110", "00100"]], ["smile", ["01010", "01010", "00000", "10001", "01110"]],
     ["arrow", ["00100", "01110", "10101", "00100", "00100"]], ["house", ["00100", "01110", "11111", "11011", "11011"]]],
    [["alien", ["100001", "011110", "110011", "111111", "010010", "100001"]], ["tree", ["001100", "011110", "111111", "011110", "001100", "001100"]],
     ["robot", ["011110", "101101", "111111", "010010", "111111", "100001"]], ["heart", ["110011", "111111", "111111", "011110", "001100", "000000"]]],
    [["alien", ["0100010", "0011100", "0111110", "1101011", "1111111", "0100010", "1000001"]], ["smile", ["0111110", "1000001", "1010101", "1000001", "1011101", "1000001", "0111110"]],
     ["rocket", ["0001000", "0011100", "0011100", "0111110", "0111110", "0101010", "1000001"]], ["key", ["0011100", "0010100", "0011100", "0001000", "0001000", "0001100", "0001100"]]],
    [["alien", ["00100100", "00111100", "01111110", "11011011", "11111111", "00100100", "01011010", "10100101"]], ["heart", ["01100110", "11111111", "11111111", "11111111", "01111110", "00111100", "00011000", "00000000"]],
     ["smile", ["00111100", "01000010", "10100101", "10000001", "10100101", "10011001", "01000010", "00111100"]], ["ghost", ["00111100", "01111110", "11011011", "11011011", "11111111", "11111111", "11111111", "10100101"]]]
  ];

  /* A number with at least 2 lights on, so there is something to add */
  function codeNumber(bits) {
    let n;
    do { n = ri(3, (1 << bits) - 1); } while ((n & (n - 1)) === 0);
    return n;
  }
  const onValues = (n, bits) => { const v = []; for (let b = bits - 1; b >= 0; b--) if (n & (1 << b)) v.push(1 << b); return v; };
  /* A light code in words, for the coach's worked example */
  function codeExample() {
    const vals = [[4, 1], [4, 2], [2, 1], [4, 2, 1], [8, 2], [8, 1]][ri(0, 5)], n = vals.reduce((a, b) => a + b, 0);
    return KIT.example(t("ex_cd1_q", { list: vals.join(", ") }), "cd1_reveal", { sum: vals.join(" + ") }, "n", n);
  }
  KIT.ssCode = { onValues, example: codeExample };

  KIT.jobs.code = function (mount) {
    const STD = ["PS4_3"];
    const sh = KIT.JobShell({ id: "code", title: t("job_code"), rounds: 3, standards: STD, allStandards: STD });
    mount(sh.root);
    const stars = [0, 0, 0];
    [round1, round2, round3][KIT.demoRound || 0](); KIT.demoRound = 0; // demo mode can start on any round

    /* Round 1: read the code */
    function round1() {
      AD.round(sh, "code", 0); sh.clearStage();
      const bits = BITS[AD.level("code")], n = codeNumber(bits), vals = onValues(n, bits);
      const row = art.lightRow(bits);
      row.set(n);
      sh.svg.append(art.techBg(), art.stageText(400, 70, t("cd_incoming"), { "font-size": 28 }), row.g);
      sh.setPrompt(t("cd1_prompt"));
      const v = { list: vals.join(", "), sum: vals.join(" + "), n };
      AD.ask(sh, "code", {
        answer: n, hints: [t("cd1_h1"), t("cd1_h2", v)], reveal: t("cd1_reveal", v), good: t("cd1_good", v), example: codeExample,
        done: (star) => { stars[0] = star ? 1 : 0; setTimeout(() => sh.nextButton(t("next"), round2), 800); }
      });
    }

    /* Round 2: send a number by switching lights on */
    function round2() {
      AD.round(sh, "code", 1); sh.clearStage();
      const lv = AD.level("code"), bits = BITS[lv], n = codeNumber(bits);
      const row = art.lightRow(bits, { cy: 270 });
      let cur = 0, over = false;
      const total = art.stageText(400, 500, "", { "font-size": 26, fill: "#FFD23F" });
      const showTotal = () => { total.textContent = lv === 0 || over ? t("cd2_total", { s: cur }) : ""; };
      row.bulbs.forEach((b) => {
        const flip = () => { if (over) return; cur ^= b.value; b.set(cur & b.value); cur & b.value ? sfx.pop() : sfx.tap(); showTotal(); };
        b.g.classList.add("tappable");
        b.g.addEventListener("click", flip);
        KIT.keyActivate(b.g, t("cd_light", { v: b.value }), flip);
      });
      sh.svg.append(art.techBg(), art.stageText(400, 78, t("cd2_send"), { "font-size": 24 }),
        art.label(400, 128, String(n), { size: 40, fill: "#FFD23F" }), row.g, total);
      showTotal();
      sh.setPrompt(t("cd2_prompt", { n }));
      const v = { n, sum: onValues(n, bits).join(" + "), k: onValues(n, bits).length };
      sh.setWork(AD.checker(sh, "code", {
        ready: () => cur ? "" : t("cd2_none"),
        check: (wrong) => cur === n ? true : t(cur > n ? "cd2_high" : "cd2_low", { s: cur, n }) + (wrong ? " " + t("cd2_h2", { big: onValues(n, bits)[0] }) : ""),
        reveal: () => { over = true; cur = n; row.set(n); showTotal(); return t("cd2_reveal", v); },
        good: t("cd2_good", v),
        done: (star) => { over = true; showTotal(); stars[1] = star ? 1 : 0; setTimeout(() => sh.nextButton(t("next"), round3), 800); }
      }));
    }

    /* Round 3: turn row codes into a picture */
    function round3() {
      AD.round(sh, "code", 2); sh.clearStage();
      const lv = AD.level("code");
      const [name, rows] = pick(PICS[lv]);
      const W = rows[0].length, H = rows.length;
      const grid = art.pixelGrid(W, H, { x: 330, y: 70, w: 420, h: 420 }, { color: "#FFD23F" });
      const f = grid.f;
      sh.svg.append(art.techBg(), art.stageText(170, f.Y(0) - 22, t("cd3_codes"), { "font-size": 20 }), grid.g);
      const codeEls = rows.map((code, r) => {
        const el = s("g", { class: "row-code" },
          s("rect", { x: 170 - W * 13 - 14, y: f.Y(r) + f.u / 2 - 20, width: W * 26 + 28, height: 40, rx: 10 }),
          s("text", { x: 170, y: f.Y(r) + f.u / 2 + 10, "text-anchor": "middle", "font-size": 28, "font-weight": 800, "font-family": "ui-monospace, Menlo, Consolas, monospace", "letter-spacing": 6 }, code),
          s("path", { d: `M${170 + W * 13 + 22} ${f.Y(r) + f.u / 2} H${f.X(0) - 16}`, stroke: "#5C6BC0", "stroke-width": 3, "stroke-dasharray": "5 5" }));
        sh.svg.append(el);
        return el;
      });
      const paint = KIT.ssPaint(sh, grid, () => true, (r, c) => t("px_label", { r: r + 1, c: c + 1 }));
      const rowOk = (r) => [...rows[r]].every((ch, c) => grid.get(r, c) === (ch === "1"));
      const mark = () => { let bad = 0; codeEls.forEach((el, r) => { const ok = rowOk(r); el.classList.toggle("bad", !ok); el.classList.toggle("ok", ok); if (!ok) bad++; }); return bad; };
      sh.setPrompt(t("cd3_prompt"));
      sh.setWork(AD.checker(sh, "code", {
        ready: () => { let any = false; grid.each((r, c) => { if (grid.get(r, c)) any = true; }); return any ? "" : t("cd3_none"); },
        check: (wrong) => { const bad = mark(); return bad === 0 ? true : t(wrong ? "cd3_h2" : "cd3_h1", { k: bad }); },
        reveal: () => { grid.load(rows); mark(); return t("cd3_reveal", { pic: t("pic_" + name) }); },
        good: t("cd3_good", { pic: t("pic_" + name) }),
        done: (star) => {
          paint.lock(); stars[2] = star ? 1 : 0;
          setTimeout(() => sh.nextButton(t("continue"), () => sh.finish({ stars, unlocks: ["coder"], msg: t("cd_done_msg") })), 800);
        }
      }));
    }
  };
})();
