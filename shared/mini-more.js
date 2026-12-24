/* More pieces for the career mini games, added when Crew Boss, Bot Delivery, and Waiting Room were built.
   Loaded by a mini game page after shared/mini.js. My Farm does not need it.

   - KIT.mini.LOOKS, lookEntry, lookFace: the six preset looks a player picks from, as a 3D person or a flat face
   - KIT.mini.people3d(st): people on a 3D stage (shared/vg3d.js) who idle, walk, wave, and cheer, and a
                            picture of one for the closet
   - KIT.mini.crew(after):  every career person in this game on one list, with the gifts each still has to give
   - KIT.mini.steps(o):     a short "Try my job" task made of steps. A wrong answer is explained and costs nothing
   - KIT.mini.once(key):    true the first time only (saved)

   Read-aloud: words are read only when Auto read is on or the student taps a speaker button (GAMEPLAY section 12). */
(function () {
  const { h, s, t, sfx, store } = KIT, MK = KIT.mini, G = KIT.GAME, A = KIT.art;
  const speakIf = (html) => { if (store.s.settings.autoRead) KIT.speak(KIT.plain(html)); };
  const speakBtn = (words) => KIT.canSpeak ? h("button", { type: "button", class: "speak inline", "aria-label": t("read_aloud"), title: t("read_aloud"), onclick: () => KIT.speak(KIT.plain(words())) }, KIT.speakerIcon()) : null;
  MK.speakIf = speakIf; MK.speakBtn = speakBtn;
  MK.once = (key) => { const m = MK.S(); if (m.seen[key]) return false; m.seen[key] = true; MK.save(); return true; };

  /* ---------- The player's looks (the same six as My Farm) ---------- */
  /* The six looks and the 3D person maker are in shared/art.js, so the reference viewer can use them */
  const LOOKS = MK.LOOKS = A.miniLooks;
  MK.lookEntry = A.lookEntry;
  /* The same look as a flat face. o: what A.person takes (hatStyle, hat, shirt, mask...) */
  MK.lookFace = (i, o) => { const L = typeof i === "object" ? i : LOOKS[i || 0] || LOOKS[0]; return A.person(Object.assign({ skin: L.skin, hair: L.hair, shirt: L.shirt, hatStyle: "none", stripes: false, bg: "#FFF3D6" }, o || {})); };

  /* ---------- The neighbors: ten people from the community ----------
     They are the customers in Crew Boss and Bot Delivery and the patients in Waiting Room. A neighbor keeps the same
     name (nb_0 to nb_9 in strings-mini.js) and the same look in every mini game. Their pictures are taken from the 3D
     characters ahead of time by tools/people-pics.js (shared/pics-people.js), so every screen shows the 3D person,
     with or without a 3D scene (Chris, 2026-12-13: always 3D characters). */
  const NEIGHBORS = MK.NEIGHBORS = [
    { id: "MINI-LEE", head: "Knight", skin: "#F1C27D", hair: "#2B1B12", shirt: "#5FA052" },
    { id: "MINI-GARCIA", head: "Rogue", skin: "#C68642", hair: "#3B2416", shirt: "#6FA8DC" },
    { id: "MINI-SINGH", head: "Ranger", skin: "#A56A3A", hair: "#1B1B1B", shirt: "#8E6FC0" },
    { id: "MINI-VANG", head: "Mage", skin: "#E0AC69", hair: "#1B1B1B", shirt: "#D9604F" },
    { id: "MINI-JOHNSON", head: "Rogue", skin: "#5E3A22", hair: "#1B1B1B", shirt: "#EDB84A" },
    { id: "MINI-MOUA", head: "Rogue", skin: "#F1C27D", hair: "#1B1B1B", shirt: "#2F8F92" },
    { id: "MINI-YANG", head: "Barbarian", skin: "#E8B98A", hair: "#3B2416", shirt: "#E59550" },
    { id: "MINI-ANA", head: "Mage", skin: "#C68642", hair: "#5D4037", shirt: "#C0607B" },
    { id: "MINI-LEO", head: "Knight", skin: "#8D5524", hair: "#1B1B1B", shirt: "#4E8AC9" },
    { id: "MINI-MAYA", head: "Rogue", skin: "#F6D5B8", hair: "#B5793C", shirt: "#7FB24A" }
  ];
  /* The 3D person. The real copy of each neighbor is their entry in the cast (character-viewer/cast.js, MINI-...).
     The colors above are only for the flat stand-in face. */
  MK.neighborEntry = (n) => {
    const N = NEIGHBORS[n % NEIGHBORS.length];
    return (window.CAST || []).find((c) => c.id === N.id) || MK.lookEntry(N, { clothes: (R, L) => R.polo(L.shirt), pants: "#6B5E57", shoes: "#4A3F3A" });
  };
  /* A neighbor's picture: an <img>, or an SVG <image> when box = [x, y, width, height] is given. The flat face is
     only a stand-in for a picture file that did not load. */
  MK.neighborPic = function (n, box) {
    n = n % NEIGHBORS.length;
    const src = KIT.peoplePics && KIT.peoplePics["nb" + n];
    if (!src) {
      const f = MK.lookFace(NEIGHBORS[n], { bg: "#FFF3D6" });
      if (box) ["x", "y", "width", "height"].forEach((k, i) => f.setAttribute(k, box[i]));
      return f;
    }
    if (!box) return KIT.h("img", { class: "person-pic", src, alt: "", draggable: "false" });
    const clip = "nbclip" + (++clipN), g = KIT.s("g", {});
    g.append(KIT.s("clipPath", { id: clip }, KIT.s("circle", { cx: box[0] + box[2] / 2, cy: box[1] + box[3] / 2, r: box[2] / 2 })),
      KIT.s("image", { href: src, x: box[0], y: box[1], width: box[2], height: box[3], "clip-path": "url(#" + clip + ")" }),
      KIT.s("circle", { cx: box[0] + box[2] / 2, cy: box[1] + box[3] / 2, r: box[2] / 2, fill: "none", stroke: "#1F2A44", "stroke-width": 2.5 }));
    return g;
  };
  let clipN = 0;

  /* ---------- People on a 3D stage ----------
     o: { size, tipHats: push hats back so the face shows from a camera that looks down (Chris, 2026-12-13) }
     make(entry, at, turn) gives a person p. Set p.to = [x, z] to walk there (p.face = the way to look after),
     p.wave = true to wave, p.cheer = seconds to cheer. Call tick(dt) every frame. */
  MK.people3d = function (st, o) {
    const T = window.THREE, SIZE = (o && o.size) || 0.62, list = [];
    function tipHat(k) {
      const BRIM = 1.88, tip = -0.62, py = BRIM, pz = -0.34;
      k.children.forEach((holder) => {
        const inner = holder.children && holder.children[0], dome = inner && inner.children && inner.children[0];
        if (!dome || !dome.geometry || dome.geometry.type !== "SphereGeometry" || Math.abs(dome.position.y - BRIM) > 0.08 || dome.scale.x < 1.1) return;
        inner.rotation.x = tip;
        inner.position.set(0, py - (py * Math.cos(tip) - pz * Math.sin(tip)), pz - (py * Math.sin(tip) + pz * Math.cos(tip)));
      });
    }
    const SPEED = { idle: 8, walk: 21, wave: 14, cheer: 16, sit: 1 };
    function make(entry, at, turn, opt) {
      let k;
      opt = opt || {};
      try { k = KIT.kkBuild(T, entry, st.mats.hard, opt.pose || "idle", { fast: true }); } catch (e) { return null; }
      if (!o || o.tipHats !== false) tipHat(k);
      k.scale.setScalar(SIZE * (opt.size || 1));
      k.traverse((x) => { x.frustumCulled = false; if (x.geometry) st.keep(x.geometry); if (x.material && x.material !== st.mats.hard) st.keep(x.material); });
      const body = new T.Group();
      body.add(k);
      body.position.set(at[0], opt.y || 0, at[1]); body.rotation.y = turn || 0;
      if (!opt.noShade) {
        const shade = new T.Mesh(st.keep(new T.CircleGeometry(0.42, 14)), st.keep(new T.MeshBasicMaterial({ color: 0x4a3214, transparent: true, opacity: 0.2, depthWrite: false })));
        shade.rotation.x = -Math.PI / 2; shade.position.y = 0.03 - (opt.y || 0);
        body.add(shade);
      }
      st.add(body);
      const p = { k, body, clip: opt.pose || "idle", base: opt.pose || "idle", t: Math.random() * 3, shown: -1, to: null, wave: false, cheer: 0, work: 0, speed: opt.speed || 4.2 };
      p.tick = (dt) => {
        let want = p.cheer > 0 ? "cheer" : p.wave ? "wave" : p.base;
        if (p.cheer > 0) p.cheer -= dt;
        /* Working: lean over the job and swing an arm for p.work seconds, then call p.onWork */
        if (p.work > 0 && !p.to) {
          p.work -= st.calm ? p.work : dt; want = "wave";
          k.rotation.x = p.work > 0 ? 0.16 + 0.16 * Math.abs(Math.sin(p.work * 13)) : 0;
          if (p.work <= 0 && p.onWork) { const fn = p.onWork; p.onWork = null; fn(); }
        }
        if (p.to) {
          const dx = p.to[0] - body.position.x, dz = p.to[1] - body.position.z, d = Math.hypot(dx, dz);
          if (st.calm || d < 0.06) { body.position.x = p.to[0]; body.position.z = p.to[1]; if (p.face !== undefined) body.rotation.y = p.face; p.to = null; if (p.onArrive) { const fn = p.onArrive; p.onArrive = null; fn(); } }
          else { const step = Math.min(d, dt * p.speed); body.position.x += dx / d * step; body.position.z += dz / d * step; body.rotation.y = Math.atan2(dx, dz); want = "walk"; }
        }
        if (st.calm) { if (p.shown < 0) { p.shown = 0; k.play(p.base, 0); } return; }
        if (want !== p.clip) { p.clip = want; p.t = 0; p.shown = -1; }
        p.t += dt;
        const n = KIT.kkClip(p.clip).n, stepBy = p.clip === "idle" ? 1 : 0.5, f = Math.floor(((p.t * (SPEED[p.clip] || 10)) % n) / stepBy) * stepBy;
        if (f !== p.shown) { p.shown = f; k.play(p.clip, f); }
      };
      list.push(p);
      return p;
    }
    return (MK.lastPeople = {
      make,
      drop(p) { if (!p) return; st.root.remove(p.body); const i = list.indexOf(p); if (i >= 0) list.splice(i, 1); },
      clear() { list.length = 0; },
      tick(dt) { for (let i = 0; i < list.length; i++) list[i].tick(dt); },
      /* A picture of a character for the closet: the whole body, or the head and shoulders when small */
      portrait(entry, small, bg) {
        let k;
        try { k = KIT.kkBuild(T, entry, st.mats.hard, "idle", { fast: true }); } catch (e) { return null; }
        k.play("idle", 0);
        k.traverse((x) => { x.frustumCulled = false; });
        const out = st.picture(k, small ? { w: 124, h: 124, pos: [0.5, 1.75, 4.6], look: [0, 1.62, 0], fov: 22, bg } : { w: 300, h: 390, pos: [0.9, 1.5, 8.6], look: [0, 1.14, 0], fov: 22, bg });
        k.traverse((x) => { if (x.geometry) x.geometry.dispose(); if (x.material && x.material !== st.mats.hard) x.material.dispose(); });
        return out;
      }
    });
  };

  MK.crewIcon = (shirt) => KIT.art.teamIcon(shirt);      // two people side by side (shared/art.js)

  /* ---------- The career crew: everyone this game can unlock, on one list ----------
     A person who has been unlocked can be tapped for their steps (KIT.mini.lessonMenu). The others show the job
     that unlocks them, so the player knows what to play next in the main game. */
  MK.crew = function (after) {
    let m;
    const tools = MK.cfg.tools || {};
    const rows = G.careers.map((c) => {
      const open = !!store.s.careers[c.id] || KIT.demo, gifts = MK.gifts(c.id), tool = tools[c.id];
      const txt = h("span", { class: "shop-txt" }, h("b", {}, t("c_" + c.id)),
        h("span", {}, !open ? t("locked_hint", { job: t("job_" + c.job) }) : tool ? t("mini_tool_" + tool) + (MK.has(c.id) ? "" : " · " + t("mini_part_meet", { name: t("c_" + c.id) })) : ""));
      return h("div", { class: "shop-item crew-row" + (open ? "" : " is-locked") },
        h("span", { class: "shop-ico crew-pic" + (open ? "" : " dim") }, c.art()), txt,
        !open ? h("span", { class: "shop-tag locked" }, t("locked"))
          : h("button", { type: "button", class: "btn" + (gifts ? " primary" : ""), onclick: () => { sfx.tap(); m.close(); MK.lessonMenu(c.id, after); } }, gifts ? t("careers_gift", { n: gifts }) : t("careers_visit")));
    });
    const leave = () => { m.close(); if (after) after(); };
    m = KIT.modal(h("div", { class: "shop crew-list" },
      h("div", { class: "shop-head" }, h("h2", {}, t("careers_title"))),
      h("p", { class: "shop-intro" }, t("careers_intro")),
      h("div", { class: "shop-list" }, rows),
      h("div", { class: "btn-row" }, h("button", { type: "button", class: "btn primary", onclick: leave }, t("mini_done")))), { cls: "mini-box", exit: leave });
    return m;
  };
  /* How many gifts the whole crew still has to give */
  MK.allGifts = () => G.careers.reduce((n, c) => n + MK.gifts(c.id), 0);

  /* ---------- "Try my job": a short task made of steps ----------
     o: { who: picture maker, title, intro, steps: [...], job: the closing line about the career, done() }
     A step is one of:
       { type: "pick",  ask, opts: [[label, right?, why], ...], pic }   choose the right one (why explains a choice)
       { type: "order", ask, items: [labels in the right order], why }  tap the steps in order
       { type: "count", ask, answer, unit, hint, why, pic }             type a number (one hint, then it is shown)
     pic is a function that draws a picture for the step. Nothing here is timed, and a wrong answer costs nothing. */
  MK.steps = function (o) {
    let m, at = 0, np = null;
    const pic = h("div", { class: "steps-pic" }), ask = h("p", { class: "steps-ask" }), work = h("div", { class: "steps-work" });
    const msg = h("p", { class: "steps-msg", role: "status" }), foot = h("div", { class: "btn-row" });
    const dots = h("div", { class: "dots steps-dots", "aria-hidden": "true" });
    const later = () => h("button", { type: "button", class: "btn", onclick: () => { stop(); m.close(); if (o.later) o.later(); } }, t("mini_later"));
    const stop = () => { KIT.stopSpeaking(); if (np) { np.disable(); np = null; } };
    const say = (html, good) => { msg.innerHTML = html; msg.className = "steps-msg" + (good === true ? " good" : good === false ? " try" : ""); KIT.announce(html); speakIf(html); };
    const shuffled = (list) => { const a = list.slice(); for (let i = a.length - 1; i > 0; i--) { const j = KIT.ri(0, i); [a[i], a[j]] = [a[j], a[i]]; } return a; };
    function solved(why) {
      stop(); sfx.good();
      const last = at === o.steps.length - 1;
      say("<b>" + t("steps_yes") + "</b> " + (why || "") + (last && o.job ? " " + o.job : ""), true);
      foot.replaceChildren(h("button", { type: "button", class: "btn primary big", onclick: () => { KIT.stopSpeaking(); if (last) { m.close(); o.done(); } else { at++; show(); } } }, last ? t("try_finish") : t("next")));
      setTimeout(() => { const b = foot.querySelector("button"); if (b) b.focus({ preventScroll: true }); }, 40);
    }
    function show() {
      const st = o.steps[at];
      m.box.querySelector(".steps").dataset.at = at;      // a short window closes up the introduction after the first step (mini-more.css)
      dots.replaceChildren(...o.steps.map((_, i) => h("i", { class: i < at ? "done" : i === at ? "now" : "" })));
      pic.replaceChildren(); pic.hidden = !st.pic;
      if (st.pic) pic.append(st.pic());
      ask.replaceChildren(st.ask, speakBtn(() => st.ask));
      foot.replaceChildren(later());
      msg.textContent = ""; msg.className = "steps-msg";
      KIT.announce(st.ask); speakIf(st.ask);
      if (st.type === "pick") {
        work.className = "steps-work pick";
        work.replaceChildren(...shuffled(st.opts).map(([label, right, why]) => {
          const b = h("button", { type: "button", class: "btn steps-opt" }, label);
          b.addEventListener("click", () => {
            if (right) { [...work.children].forEach((x) => { x.disabled = true; }); b.classList.add("right"); b.prepend(h("span", { class: "mark", "aria-hidden": "true" }, "✓ ")); solved(why); }
            else { sfx.tap(); b.disabled = true; b.classList.add("wrong"); say(t("steps_no") + " " + (why || ""), false); }
          });
          return b;
        }));
      } else if (st.type === "order") {
        let n = 0;
        work.className = "steps-work order";
        work.replaceChildren(...shuffled(st.items.map((label, i) => [label, i])).map(([label, i]) => {
          const num = h("span", { class: "order-n", "aria-hidden": "true" }, "");
          const b = h("button", { type: "button", class: "btn steps-opt" }, num, h("span", {}, label));
          b.addEventListener("click", () => {
            if (i !== n) { sfx.tap(); say(t(n ? "steps_order_no" : "steps_order_first"), false); return; }
            n++; sfx.pop(); b.disabled = true; b.classList.add("right"); num.textContent = n; b.style.order = n;
            if (n === st.items.length) solved(st.why); else say(t("steps_order_more", { n: st.items.length - n }));
          });
          return b;
        }));
      } else {
        let tries = 0;
        work.className = "steps-work count";
        np = KIT.Numpad({ unit: st.unit || "", onSubmit: (v) => {
          if (v === st.answer) return solved(st.why);
          tries++; sfx.tap(); np.shake(); np.clear();
          if (tries >= 2) { stop(); say(t("steps_shown", { n: st.answer }) + " " + (st.why || ""), false); foot.replaceChildren(h("button", { type: "button", class: "btn primary big", onclick: () => { if (at === o.steps.length - 1) { m.close(); o.done(); } else { at++; show(); } } }, at === o.steps.length - 1 ? t("try_finish") : t("next"))); }
          else say(t("steps_no") + " " + (st.hint || ""), false);
        } });
        work.replaceChildren(np.el);
      }
    }
    m = KIT.modal(h("div", { class: "lesson try steps" },
      h("div", { class: "lesson-head" }, h("span", { class: "lesson-pic" }, o.who()), h("div", {}, h("h2", {}, o.title), h("p", {}, o.intro, speakBtn(() => o.intro)))),
      dots,
      h("div", { class: "steps-cols" }, pic, h("div", { class: "steps-side" }, ask, work, msg)),
      foot), { cls: "mini-box try-box", noEscape: true });
    show();
    return m;
  };
})();
