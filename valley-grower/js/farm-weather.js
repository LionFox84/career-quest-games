/* My Farm's weather: rain on rainy days, and dust and leaves on dry wind days, over the picture of the farm (js/farm.js).
   It is a flat drawing on a see-through canvas, under the plot tags and buttons, so the words stay easy to read. It draws
   about 30 pictures a second and stops when the weather is plain. With reduce motion on, it draws one still picture.

   KIT.farmWeather(stage, before, puddles) returns:
     set(kind)   "rain", "dry", or null for plain weather
     destroy()
   before is the element the canvas goes under. puddles() returns the places for puddles, on the 800 by 560 picture. */
(function () {
  const { h } = KIT, rnd = (a, b) => a + Math.random() * (b - a);
  const L = -330, R = 1130, TOP = -60, BOT = 620;                 // a wide window shows more than the 800 by 560 picture

  KIT.farmWeather = function (stage, before, puddles) {
    const cv = h("canvas", { class: "farm-weather", "aria-hidden": "true", hidden: true }), g = cv.getContext("2d");
    if (!g) return { set() {}, destroy() {} };
    stage.insertBefore(cv, before);
    let kind = null, bits = [], rings = [], raf = 0, last = 0;

    const size = () => {
      const k = Math.min(1.5, window.devicePixelRatio || 1), w = Math.round(stage.clientWidth * k), hh = Math.round(stage.clientHeight * k);
      if (cv.width !== w || cv.height !== hh) { cv.width = w; cv.height = hh; }
    };
    /* The same fit as the SVG picture: 800 by 560, whole and in the middle */
    const fit = () => { const k = Math.min(cv.width / 800, cv.height / 560); g.setTransform(k, 0, 0, k, (cv.width - 800 * k) / 2, (cv.height - 560 * k) / 2); };

    const drop = () => ({ x: rnd(L, R + 160), y: rnd(TOP, BOT), l: rnd(14, 28), v: rnd(620, 860), w: rnd(1.3, 2.4), a: rnd(0.4, 0.8) });
    const ring = () => ({ x: rnd(L, R), y: rnd(190, BOT), t: rnd(0, 0.6), s: rnd(5, 10) });
    const leaf = () => ({ x: rnd(L, R), y: rnd(30, BOT), v: rnd(120, 230), r: rnd(0, 6), spin: rnd(1.5, 4), s: rnd(6, 10), c: ["#B5651D", "#D99A2B", "#8A6A2B"][Math.floor(rnd(0, 3))], leaf: true });
    const gust = () => ({ x: rnd(L, R), y: rnd(20, BOT), v: rnd(260, 380), l: rnd(90, 230), w: rnd(1.8, 3.6), curl: Math.random() < 0.3 });
    const cloud = () => ({ x: rnd(L, R), y: rnd(300, BOT), v: rnd(50, 90), s: rnd(40, 80), dust: true });

    function rain(dt) {
      g.fillStyle = "rgba(38, 62, 92, .30)"; g.fillRect(L * 2, TOP * 4, 3000, 1600);
      puddles().forEach(([x, y, w]) => {
        g.fillStyle = "rgba(160, 198, 226, .62)"; g.beginPath(); g.ellipse(x, y, w, w * 0.26, 0, 0, 7); g.fill();
        g.strokeStyle = "rgba(235, 246, 255, .8)"; g.lineWidth = 1.6; g.beginPath(); g.ellipse(x - w * 0.15, y, w * 0.5, w * 0.12, 0, 3.4, 5.6); g.stroke();
      });
      rings.forEach((q) => {
        q.t += dt; if (q.t > 0.6) { q.x = rnd(L, R); q.y = rnd(190, BOT); q.t = 0; }
        const k = q.t / 0.6; g.strokeStyle = `rgba(228, 241, 252, ${(0.75 * (1 - k)).toFixed(2)})`; g.lineWidth = 1.5; g.beginPath(); g.ellipse(q.x, q.y, 2 + q.s * k, 1 + q.s * 0.36 * k, 0, 0, 7); g.stroke();
      });
      g.lineCap = "round";
      bits.forEach((q) => {
        q.y += q.v * dt; q.x -= q.v * 0.27 * dt;
        if (q.y > BOT) { q.y -= BOT - TOP; q.x = rnd(L, R + 160); }
        g.strokeStyle = `rgba(214, 234, 250, ${q.a.toFixed(2)})`; g.lineWidth = q.w; g.beginPath(); g.moveTo(q.x, q.y); g.lineTo(q.x - q.l * 0.27, q.y + q.l); g.stroke();
      });
    }
    function wind(dt, now) {
      g.fillStyle = "rgba(226, 170, 92, .17)"; g.fillRect(L * 2, TOP * 4, 3000, 1600);
      g.lineCap = "round";
      bits.forEach((q) => {
        q.x += q.v * dt; if (q.x > R + 40) { q.x = L - 240; q.y = q.dust ? rnd(300, BOT) : rnd(20, BOT); }
        if (q.dust) {
          const c = g.createRadialGradient(q.x, q.y, 0, q.x, q.y, q.s); c.addColorStop(0, "rgba(232, 196, 140, .5)"); c.addColorStop(1, "rgba(232, 196, 140, 0)");
          g.fillStyle = c; g.fillRect(q.x - q.s, q.y - q.s, 2 * q.s, 2 * q.s);
        } else if (q.leaf) {
          q.r += q.spin * dt;
          g.save(); g.translate(q.x, q.y + Math.sin(now / 300 + q.s * 9) * 9); g.rotate(q.r); g.fillStyle = q.c; g.strokeStyle = "rgba(74, 47, 27, .7)"; g.lineWidth = 1.3; g.beginPath(); g.ellipse(0, 0, q.s, q.s * 0.45, 0, 0, 7); g.fill(); g.stroke(); g.restore();
        } else {
          const { x, y, l } = q, c = g.createLinearGradient(x, 0, x + l, 0); c.addColorStop(0, "rgba(255, 249, 230, 0)"); c.addColorStop(0.6, "rgba(255, 249, 230, .85)"); c.addColorStop(1, "rgba(255, 249, 230, 0)");
          g.strokeStyle = c; g.lineWidth = q.w; g.beginPath(); g.moveTo(x, y); g.bezierCurveTo(x + l * 0.3, y - 12, x + l * 0.6, y + 12, x + l, y - 4); if (q.curl) g.arc(x + l * 0.8, y - 14, 10, 1.2, -2.4, true); g.stroke();
        }
      });
    }
    function draw(dt, now) {
      size();
      g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, cv.width, cv.height); fit();
      (kind === "rain" ? rain : wind)(dt, now);
    }
    function loop(now) {
      raf = requestAnimationFrame(loop);
      if (now - last < 30) return;
      draw(Math.min(0.06, (now - last) / 1000), now); last = now;
    }
    const still = () => { if (kind && KIT.reducedMotion()) draw(0, 0); };
    window.addEventListener("resize", still);
    return {
      set(next) {
        if (next === kind) return;
        kind = next; cancelAnimationFrame(raf); cv.hidden = !kind;
        if (!kind) return;
        const many = (n, make) => Array.from({ length: n }, make);
        bits = kind === "rain" ? many(230, drop) : [].concat(many(7, cloud), many(20, gust), many(26, leaf));
        rings = kind === "rain" ? many(46, ring) : [];
        if (KIT.reducedMotion()) draw(0, 0); else { last = performance.now(); raf = requestAnimationFrame(loop); }
      },
      destroy() { cancelAnimationFrame(raf); window.removeEventListener("resize", still); cv.remove(); }
    };
  };
})();
