/* Patient tasks: one math job for each room, with 4 levels each (see shared/adapt.js).
   Level 1 (Apprentice) is 4th grade level. Each maker returns the answer, the unit,
   the standards it practices, and the numbers the words need (see js/strings.js).
   R is an optional seeded random source (used by the Daily Job so every student gets the same numbers). */
(function () {
  const { ri, t } = KIT;
  const any = { int: ri, pick: (a) => a[Math.floor(Math.random() * a.length)] };
  const clock = (hr, min) => hr + ":" + String(min).padStart(2, "0");
  const comma = (n) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ",");

  const T = KIT.crTasks = {
    /* ---------- Morning Shift ---------- */

    /* Front desk (medical assistant): how long is the visit? Time intervals, 4.MD.A.2 */
    checkin(lv, R) {
      R = R || any;
      const hr = R.pick([8, 9, 10, 1, 2]);
      let sm, dur;
      if (lv === 0) { sm = 0; dur = R.int(3, 9) * 5; }
      else if (lv === 1) { sm = R.int(1, 5) * 5; dur = R.int(3, 6) * 5; }
      else if (lv === 2) { sm = R.int(7, 10) * 5; dur = R.int(5, 9) * 5; }
      else { sm = R.int(3, 9) * 5; dur = 60 + R.int(1, 10) * 5; }
      if (lv === 2 && sm + dur === 60) dur += 5;      // always past the next hour, so there are two parts to add
      const end = sm + dur, eh = hr + Math.floor(end / 60), em = end % 60;
      const toHour = 60 - sm;
      return { track: "time", std: ["4MDA2"], answer: dur, unit: "u_min", key: lv === 1 ? "tmA" : "tm" + lv, pk: "tm",
        v: { s: clock(hr, sm), e: clock(eh, em), sm, em, next: clock(hr + 1, 0), a: toHour, b: dur - toHour, s1: clock(hr + 1, sm), rest: dur - 60, ans: dur } };
    },
    /* Exam room (nurse): heart rate. Multiplication, 4.NBT.B.5 and 4.MD.A.2 */
    exam(lv, R) {
      R = R || any;
      if (lv === 3) {
        const r = R.int(16, 20), e = r + R.int(5, 12);
        return { track: "pulse", std: ["4OAA3", "4NBT5"], answer: (e - r) * 4, unit: "u_beats", key: "pu3", v: { r, e, r4: r * 4, e4: e * 4, ans: (e - r) * 4 } };
      }
      const [sec, g, lo, hi] = [[30, 2, 30, 45], [15, 4, 16, 25], [10, 6, 11, 19]][lv];
      const b = R.int(lo, hi);
      return { track: "pulse", std: ["4NBT5", "4MDA2"], answer: b * g, unit: "u_beats", key: "pu", v: { b, g, sec, ans: b * g } };
    },
    /* Pharmacy (pharmacy technician): medicine in mL. Multi-step, 4.MD.A.2 and 4.OA.A.3 */
    pharmacy(lv, R) {
      R = R || any;
      if (lv === 0) { const a = R.pick([5, 10]), d = R.int(2, 5); return { track: "dose", std: ["4MDA2"], answer: a * d, unit: "u_mL", key: "ph0", v: { a, d, ans: a * d } }; }
      if (lv === 1) { const a = R.pick([5, 10]), k = R.int(2, 3), d = R.int(3, 7); return { track: "dose", std: ["4MDA2", "4OAA3"], answer: a * k * d, unit: "u_mL", key: "ph1", v: { a, k, d, day: a * k, ans: a * k * d } }; }
      const a = lv === 2 ? R.pick([5, 10]) : R.pick([10, 15, 20]), k = lv === 2 ? R.int(2, 3) : R.int(2, 4), d = lv === 2 ? R.int(3, 5) : R.int(5, 7);
      const used = a * k * d;
      const B = R.pick((lv === 2 ? [200, 250, 300] : [500, 750, 1000]).filter((x) => x > used));
      return { track: "dose", std: ["4MDA2", "4OAA3"], answer: B - used, unit: "u_mL", key: "ph2", v: { a, k, d, B: comma(B), day: a * k, used, ans: B - used } };
    },
    /* Lab (biomedical lab scientist): change bigger units to smaller units, 4.MD.A.1 */
    lab(lv, R) {
      R = R || any;
      const m = R.int(2, 17) * 50;
      if (lv === 0) { const k = R.int(2, 9); return { track: "convert", std: ["4MDA1"], answer: k * 1000, unit: "u_mL", key: "lb0", v: { k, k000: comma(k * 1000), ans: comma(k * 1000) } }; }
      if (lv === 1) { const k = R.int(1, 8); return { track: "convert", std: ["4MDA1"], answer: k * 1000 + m, unit: "u_mL", key: "lb1", v: { k, m, k000: comma(k * 1000), ans: comma(k * 1000 + m) } }; }
      if (lv === 2) { const k = R.int(2, 4); return { track: "convert", std: ["4MDA1"], answer: k * 1000 + m, unit: "u_g", key: "lb2", v: { k, m, k000: comma(k * 1000), ans: comma(k * 1000 + m) } }; }
      const k = R.int(2, 5);
      return { track: "convert", std: ["4MDA1", "4MDA2"], answer: k * 1000 - m, unit: "u_mL", key: "lb3", v: { k, m, k000: comma(k * 1000), ans: comma(k * 1000 - m) } };
    },
    /* Rehab gym (physical therapist): distance walked. 4.NBT.B.5, 4.NBT.B.6, 4.OA.A.3 */
    rehab(lv, R) {
      R = R || any;
      if (lv <= 1) {
        const m = lv === 0 ? R.pick([10, 11, 12, 15, 20]) : R.int(13, 28), n = lv === 0 ? R.int(2, 5) : R.int(4, 8);
        return { track: "walk", std: ["4NBT5", "4MDA2"], answer: m * n, unit: "u_m", key: "rh0", v: { m, n, ans: m * n } };
      }
      if (lv === 2) {
        const m = R.int(6, 9), laps = R.int(12, 24);
        return { track: "walk", std: ["4NBT6", "4MDA2"], answer: laps, unit: "u_laps", key: "rh2", v: { m, G: m * laps, m10: m * 10, ans: laps } };
      }
      const m = R.int(14, 26), n = R.int(4, 7), walked = m * n, G = Math.ceil((walked + R.int(40, 140)) / 50) * 50;
      return { track: "walk", std: ["4OAA3", "4MDA2"], answer: G - walked, unit: "u_m", key: "rh3", v: { m, n, G, walked, ans: G - walked } };
    },

    /* ---------- Afternoon Shift ---------- */

    /* Cardiology: heart rate, the same skill as the exam room */
    cardio(lv, R) { return T.exam(lv, R); },
    /* Dermatology: fractions of a tube of skin cream. Add and subtract fractions, 4.NF.B.3.
       The answer is the top number; the bottom number shows beside the number pad. */
    derm(lv, R) {
      R = R || any;
      const d = lv === 0 ? R.pick([4, 5, 6]) : R.pick([8, 10, 12]);
      const base = { track: "frac", std: ["4NFB3"], unitText: "/ " + d };
      if (lv <= 1) {
        const a = R.int(1, d - 2), b = R.int(1, d - 1 - a);
        return Object.assign(base, { answer: a + b, key: "fr0", v: { a, b, d, ans: a + b } });
      }
      if (lv === 2) {
        const a = R.int(1, d - 3), b = R.int(1, d - 2 - a), used = a + b;
        return Object.assign(base, { answer: d - used, key: "fr2", v: { a, b, d, used, ans: d - used } });
      }
      const a = R.int(1, d - 5), b = R.int(1, d - 4 - a), c = R.int(1, d - 3 - a - b), used = a + b + c;
      return Object.assign(base, { answer: d - used, key: "fr3", v: { a, b, c, d, used, ans: d - used } });
    },
    /* Pulmonology: breathing meter scores. Add and subtract multi-digit numbers, 4.NBT.B.4 */
    pulmo(lv, R) {
      R = R || any;
      if (lv === 0) { const y = R.int(15, 30) * 10, up = R.int(2, 9) * 10; return { track: "breath", std: ["4NBT4"], answer: up, unit: "u_pts", key: "br0", v: { y, x: y + up, ans: up } }; }
      if (lv === 1) {
        let y, x;
        do { y = R.int(150, 320); x = y + R.int(25, 120); } while (x % 10 >= y % 10);   // the ones need regrouping
        return { track: "breath", std: ["4NBT4"], answer: x - y, unit: "u_pts", key: "br0", v: { y, x, ans: x - y } };
      }
      if (lv === 2) { const a = R.int(180, 340), b = R.int(180, 340), c = R.int(180, 340); return { track: "breath", std: ["4NBT4"], answer: a + b + c, unit: "u_pts", key: "br2", v: { a, b, c, ab: a + b, ans: a + b + c } }; }
      const a = R.int(210, 380), b = R.int(210, 380), sum = a + b, G = Math.ceil((sum + R.int(30, 180)) / 50) * 50;
      return { track: "breath", std: ["4NBT4", "4OAA3"], answer: G - sum, unit: "u_pts", key: "br3", v: { a, b, sum, G: comma(G), ans: G - sum } };
    },
    /* Neurology: memory game with a number pattern that follows a rule, 4.OA.C.5 */
    neuro(lv, R) {
      R = R || any;
      let seq = [], rule, k;
      if (lv === 0) { k = R.int(2, 5); const s = R.int(1, 9); seq = [0, 1, 2, 3].map((i) => s + i * k); rule = t("rule_add", { k }); }
      else if (lv === 1 || lv === 3) {
        k = R.int(6, 12);
        if (R.int(0, 1)) { const s = R.int(3, 20); seq = [0, 1, 2, 3].map((i) => s + i * k); rule = t("rule_add", { k }); }
        else { const s = k * 5 + R.int(1, 9); seq = [0, 1, 2, 3].map((i) => s - i * k); k = -k; rule = t("rule_sub", { k: -k }); }
      } else { k = R.pick([2, 3]); const s = R.int(1, 4); seq = [0, 1, 2, 3].map((i) => s * Math.pow(k, i)); rule = t("rule_mul", { k }); }
      const last = seq[3];
      const next = lv === 2 ? last * k : last + k;
      if (lv === 3) {
        /* Expert: one number is hidden, and the question asks for the number after it */
        const after = next + k;
        return { track: "pattern", std: ["4OAC5"], answer: after, key: "pt3", v: { seq: seq.join(", "), rule, last, blank: next, ans: after } };
      }
      return { track: "pattern", std: ["4OAC5"], answer: next, key: "pt0", v: { seq: seq.join(", "), rule, last, ans: next } };
    },
    /* Dental clinic: brushing time and checkups. Multi-step problems, 4.OA.A.3 */
    dent(lv, R) {
      R = R || any;
      if (lv === 0) { const d = R.int(5, 9); return { track: "teeth", std: ["4OAA3"], answer: 2 * d, unit: "u_times", key: "dn0", v: { d, ans: 2 * d } }; }
      if (lv === 1) { const d = R.int(5, 10); return { track: "teeth", std: ["4OAA3", "4MDA2"], answer: 4 * d, unit: "u_min", key: "dn1", v: { d, ans: 4 * d } }; }
      if (lv === 2) { const r = R.int(2, 3), k = R.int(5, 8); return { track: "teeth", std: ["4OAA3"], answer: 32 - r * k, unit: "u_teeth", key: "dn2", v: { r, k, done: r * k, ans: 32 - r * k } }; }
      const p = R.int(4, 8), m = R.pick([15, 20, 25]), c = R.pick([5, 10]);
      return { track: "teeth", std: ["4OAA3", "4MDA2"], answer: p * (m + c), unit: "u_min", key: "dn3", v: { p, m, c, each: m + c, ans: p * (m + c) } };
    }
  };

  /* The words for one task, ready for the number pad: used by both missions and the replay modes */
  KIT.crAsk = function (type, q, name) {
    const v = Object.assign({ name }, q.v);
    return {
      v, key: q.key, answer: q.answer, unit: q.unitText || t(q.unit), std: q.std, track: q.track,
      prompt: `<span class="cr-role">${t("role_" + type)}</span> ` + t((q.pk || q.key) + "_p", v),
      hints: [t(q.key + "_h1", v), t(q.key + "_h2", v)], reveal: t(q.key + "_r", v), good: t("good_" + type, v),
      /* A problem of the same kind for another patient, at the easiest level that has the same steps. The coach shows it
         as a worked example after a wrong answer, and does one together after a second (askNumber in shared/ui.js). */
      example() {
        const lv = [0, 1, 2, 3].find((l) => T[type](l).key === q.key) || 0, q2 = T[type](lv);
        const others = (KIT.crNames || ["Sam"]).filter((n) => n !== name);
        const v2 = Object.assign({ name: others[ri(0, others.length - 1)] }, q2.v);
        return { q: t((q2.pk || q2.key) + "_p", v2), steps: (a) => t(q2.key + "_r", Object.assign({}, v2, { ans: a })),
          answer: q2.answer, shown: v2.ans, unit: q2.unitText || t(q2.unit) };
      }
    };
  };
})();
