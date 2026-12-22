/* The people of Clinic Rush, built from the shared KayKit characters (../shared/kk/, the same code the reference viewer uses).
   Staff and the player come from the cast list by ID. Walk-in patients are made here from the look the game picks for them:
   one of five heads, an everyday top in their shirt color, a hair piece that fits the head (a bun, ponytail, puffs, braids,
   a mustache, short hair, or a knit cap), and a wheelchair, cane, crutch, or glasses when they use one. The top and hair piece
   come from everyday() in the cast file, so the reference viewer's CR-PATIENT samples show every one of them.
   world.js still moves people by turning four limb handles (legs and arms). This file reads those handles each frame and
   plays the matching KayKit animation instead: walk, wave, cheer, or stand. Wheelchairs roll, with the wheels turning and the arms pushing. */
(function () {
  const HEADS = ["Knight", "Barbarian", "Mage", "Ranger", "Rogue"];
  /* KayKit people are about 2.3 units tall. The clinic was built for people about 1.45 tall. */
  const SCALE = 0.66;
  KIT.crPeopleNames = () => HEADS.slice();
  /* Which heads read as men and which as women. The free pack has three and two. */
  KIT.crPeopleKinds = { m: ["Knight", "Barbarian", "Ranger"], f: ["Mage", "Rogue"] };
  KIT.crPersonScale = SCALE;
  const cast = (id) => (window.CAST || []).find((c) => c.id === id);
  /* A cast entry for one walk-in patient */
  function patient(head, o) {
    const R = KIT.kkRecipes, chair = o.aid === "wheelchair";
    head = HEADS.indexOf(head) >= 0 ? head : "Knight";
    /* The same look always gets the same top and hair piece, so a patient matches their own picture */
    let mix = 0; (head + o.skin + o.hair + o.shirt + o.pants + (o.style || 0)).split("").forEach((ch) => { mix = (mix * 31 + ch.charCodeAt(0)) % 100003; });
    const e = R.everyday(head, mix, o.shirt, chair);
    return { id: "patient", extras: e.extras.concat(o.aid ? [o.aid] : []), tint: e.tint, pose: chair ? "sit" : "idle",
      kk: R.kk(head, "Rogue", R.person(o.skin, o.hair, o.pants, o.shoes), e.clothes, chair ? { lift: 0.36 } : {}) };
  }
  /* o: the look from world.js { skin, hair, shirt, pants, shoes, style, aid, badge }. o.badge marks the player.
     keep() collects things to dispose later. Returns what world.js expects: a body to place, limb handles to turn, and tick(dt). */
  KIT.crPersonRig = function (T, name, o, mat, keep) {
    const entry = o.badge ? cast("CR-PLAYER") : patient(name, o), seated = entry.pose === "sit";
    const k = KIT.kkBuild(T, entry, mat, seated ? "sit" : "idle", { fast: true });
    k.scale.setScalar(SCALE);
    k.traverse((x) => { x.frustumCulled = false; if (x.geometry) keep(x.geometry); if (x.material && x.material !== mat) keep(x.material); });
    const body = new T.Group(); body.add(k);
    const handle = () => new T.Group();
    const rig = { body, legs: [handle(), handle()], arms: [handle(), handle()], seated, baseY: 0, aid: o.aid || null };
    let cur = seated ? "sit" : "idle", t = Math.random() * 4, shown = -1, moved = 0;
    const SPEED = { walk: 21, idle: 8, wave: 14, cheer: 16 };
    /* How a person with an aid moves is in the shared kit (k.play in lib/kk-gear.js), the same code the reference viewer
       uses. This file only decides which clip to show and eases things in.
       Someone who leans on a crutch or cane celebrates calmly: both feet stay down, the aid stays in its hand, and the
       free hand waves. Someone in a wheelchair rolls: the wheels turn and the arms push the rims while the chair moves. */
    const calm = !seated && (o.aid === "crutch" || o.aid === "cane");
    let lift = 0, wag = 0;
    rig.calm = calm;
    let roll = 0, pushing = false;
    const wheelTick = (dt) => {
      if (Math.abs(rig.arms[0].rotation.x) > 0.02) moved = 0.12; else moved = Math.max(0, moved - dt);
      /* Seated, a cheer or wave is the clip's arms and head only, with no hop */
      const up0 = rig.arms[0].rotation.z < -2, up1 = rig.arms[1].rotation.z > 2, glad = up0 && up1 ? "cheer" : up1 ? "wave" : null;
      if (moved > 0) { roll += dt * 9; pushing = true; k.play("walk", 0, { roll }); }
      else if (glad) {
        if (glad !== cur) { cur = glad; t = 0; }
        t += dt; pushing = true;
        const f = Math.floor(((t * SPEED[glad]) % KIT.kkClip(glad).n) / 0.5) * 0.5;
        if (f !== shown) { shown = f; k.play(glad, f); }
      }
      else if (pushing) { pushing = false; cur = "sit"; shown = -1; k.play("sit", 0); }
    };
    rig.tick = (dt) => {
      if (seated) return wheelTick(dt);
      const up0 = rig.arms[0].rotation.z < -2, up1 = rig.arms[1].rotation.z > 2;
      if (Math.abs(rig.legs[0].rotation.x) + Math.abs(rig.arms[0].rotation.x) > 0.02) moved = 0.12; else moved = Math.max(0, moved - dt);
      let want = up0 && up1 ? "cheer" : up1 ? "wave" : moved > 0 ? "walk" : "idle";
      const glad = calm && (want === "cheer" || want === "wave");
      if (glad) want = "idle";
      if (want !== cur) { cur = want; t = 0; shown = -1; }
      if (calm && (glad || lift > 0)) {
        lift = glad ? Math.min(1, lift + dt * 5) : Math.max(0, lift - dt * 5); wag += dt;
        shown = -1;   // draw again so the raised arm shows
      }
      t += dt;
      const n = KIT.kkClip(cur).n;
      /* Standing still only needs a few poses a second. Moving gets two poses per animation frame. */
      const step = cur === "idle" ? 1 : 0.5, f = Math.floor(((t * SPEED[cur]) % n) / step) * step;
      if (f !== shown) { shown = f; k.play(cur, f, calm ? { up: lift, wag } : null); }
    };
    return rig;
  };
  /* Aids are part of the character now (see patient above), so there is nothing to add afterward */
  KIT.crAddAid = function () {};

  /* The defibrillator kit on the supply cabinets is still the piece from Kenney's Mini Characters pack (CC0) */
  KIT.crAidData = {"defib":{"min":[-0.2255,0.0,-0.14],"span":0.58,"p":"JxQAAAAA3rIAAAAAAAASFgAABccSFgAApA0jrAAAYLkjrAAAzyU0wgAANqE0wgAAJxQAAAAAAAASFgAAJxQAAAlLAAASFglLAAASFgAApA0jrAAAAAASFglLpA0jrAlL3rIAAAlL3rIAAAAAJxQAAAlLJxQAAAAANqE0wgAANqE0wglLzyU0wgAAzyU0wglLBccSFgAA3rIAAAAABccSFglL3rIAAAlLYLkjrAAABccSFgAAYLkjrAlLBccSFglLYLkjrAAAYLkjrAlLNqE0wgAANqE0wglLzyU0wgAAzyU0wglLpA0jrAAApA0jrAlL5300wrkn532w3Lkn5300wglL532w3AlLHkmw3LknHkk0wrknHkmw3AlLHkk0wglL532w3AlL532w3LknHkmw3AlLHkmw3LknNqHt6bknNqE0wrknNqHt6QlLNqE0wglLzyU0wrknHkk0wrknzyXt6bknHkmw3LknNqHt6bkn4Dv//7knJIv//7kn532w3LknNqE0wrkn5300wrknNqE0wglL5300wglLNqHt6QlL532w3AlLHkmw3AlLzyXt6QlLJIv//wlL4Dv//wlLzyU0wglLHkk0wglLzyU0wrknzyXt6bknzyU0wglLzyXt6QlLJIv//7knJIv//wlL4Dv//7kn4Dv//wlL4Dv//7kn4Dv//wlLzyXt6bknzyXt6QlLJIv//7knNqHt6bknJIv//wlLNqHt6QlLYLkjrAlLYLkjrMJyNqE0wglLNqE0wsJyNqE0wglLNqE0wsJyzyU0wglLzyU0wsJyzyU0wglLzyU0wsJypA0jrAlLpA0jrMJyAAASFglLpA0jrAlLAAASFsJypA0jrMJy3rIAAMJy3rIAAAlLJxQAAMJyJxQAAAlLBccSFglL3rIAAAlLBccSFsJy3rIAAMJyJxQAAAlLAAASFglLJxQAAMJyAAASFsJyYLkjrAlLBccSFglLYLkjrMJyBccSFsJy3rIAAMJyJxQAAMJyBccSFsJyAAASFsJyYLkjrMJypA0jrMJyNqE0wsJyzyU0wsJycU1pi5Z7K2Cog5Z7tzqog5Z7gmOWe5Z79TLucJZ7Toyog5Z72maog5Z7lHlpi5Z7EJTucJZ7tzo0XpZ7Tow0XpZ7gmMjOpZ7","n":"AACBAACBAACBAACBAACBAACBAACBAACBzYz7iNcAzYz7iNcAiNcAjjj9iNcAjjj9M4z7M4z7zYz7zYz7LnYALnYA0nYA0nYAeNcAM4z7eNcAM4z7cjj9eNcAcjj9eNcAcjj9cjj9LnYALnYA0nYA0nYAjjj9jjj9gQAAgQAAgQAAgQAAfwAAfwAAfwAAfwAAAIEAAIEAAIEAAIEAdTH9fwAAdTH9fwAAAACBAACBAACBAACBAACBAACBAACBAACBAACBAACBAAB/AAB/AAB/AAB/AAB/AAB/AAB/AAB/AAB/AAB/gQAAizH9gQAAizH9MXX9MXX9z3X9z3X9z3X9z3X9izH9izH9MXX9dTH9MXX9dTH9cjj9cjj9LnYALnYALnYALnYA0nYA0nYA0nYA0nYAjjj9jjj9iNcAjjj9iNcAjjj9M4z7M4z7zYz7zYz7eNcAM4z7eNcAM4z7zYz7iNcAzYz7iNcAcjj9eNcAcjj9eNcAAAB/AAB/AAB/AAB/AAB/AAB/AAB/AAB/AAB/AAB/AAB/AAB/AAB/AAB/AAB/AAB/AAB/AAB/AAB/AAB/","c":"f3qif3qih4Goh4GouLHMuLHMv7jSv7jSf3qih4Gof3qih4Goh4GouLHMh4GouLHMf3qif3qif3qif3qiv7jSv7jSv7jSv7jSh4Gof3qih4Gof3qiuLHMh4GouLHMh4GouLHMuLHMv7jSv7jSv7jSv7jSuLHMuLHMj4munZe5j4munZe5nZe5j4munZe5j4munZe5nZe5nZe5nZe5o529j4muo529j4muj4muj4muo529nZe5o529rqjFrqjFnZe5j4muj4muj4muj4muo529nZe5nZe5o529rqjFrqjFj4muj4muj4muo529j4muo529rqjFrqjFrqjFrqjFrqjFrqjFo529o529rqjFo529rqjFo52993FM93FM+3NK+3NK+3NK+3NK+3NK+3NK+3NK+3NK93FM93FM2mFS93FM2mFS93FM119U119U119U119U2mFS119U2mFS119U119U2mFS119U2mFS93FM2mFS93FM2mFS119U119U2mFS2mFS93FM93FM+3NK+3NK//3z//jv//jv+fLs8uvo//jv//jv//3z8uvo5uDg5uDgzcfR","i":"AgABAAAAAQACAAMAAwACAAQAAwAEAAUABQAEAAYABQAGAAcACgAJAAgACQAKAAsADgANAAwADQAOAA8AEgARABAAEQASABMAFgAVABQAFQAWABcAGgAZABgAGQAaABsAHgAdABwAHQAeAB8AIgAhACAAIQAiACMAJgAlACQAJQAmACcAKgApACgAKQAqACsALgAtACwALQAuAC8AMgAxADAAMQAyADMANgA1ADQANQA2ADcAOgA5ADgAOQA6ADsAPAA7ADoAPAA6AD0APAA9AD4APAA/ADsAQAA/ADwAPwBAAEEARABDAEIAQwBEAEUARQBEAEYARwBGAEQARwBEAEgARwBIAEkASgBGAEcARgBKAEsATgBNAEwATQBOAE8AUgBRAFAAUQBSAFMAVgBVAFQAVQBWAFcAWgBZAFgAWQBaAFsAXgBdAFwAXQBeAF8AYgBhAGAAYQBiAGMAZgBlAGQAZQBmAGcAagBpAGgAaQBqAGsAbgBtAGwAbQBuAG8AcgBxAHAAcQByAHMAdgB1AHQAdQB2AHcAegB5AHgAeQB6AHsAfgB9AHwAfQB+AH8AfwB+AIAAfwCAAIEAgQCAAIIAgQCCAIMAhgCFAIQAhgCHAIUAhwCGAIgAiACJAIcAhwCJAIoAigCJAIsAiACMAIkAjQCMAIgAjQCOAIwAjgCNAI8A"}};
  const unpack = (b64, Type) => { const str = atob(b64), u = new Uint8Array(str.length); for (let i = 0; i < str.length; i++) u[i] = str.charCodeAt(i); return new Type(u.buffer); };
  KIT.crAid = function (T, name, mat, keep) {
    const d = KIT.crAidData[name];
    if (!d) return null;
    const p = unpack(d.p, Uint16Array), n = unpack(d.n, Int8Array), c = unpack(d.c, Uint8Array), k = d.span / 65535, cnt = p.length / 3;
    const P = new Float32Array(cnt * 3), N = new Float32Array(cnt * 3), C = new Float32Array(cnt * 3);
    for (let a = 0; a < cnt * 3; a++) { P[a] = p[a] * k + d.min[a % 3]; N[a] = n[a] / 127; C[a] = c[a] / 255; }
    const geo = keep(new T.BufferGeometry());
    geo.setAttribute("position", new T.BufferAttribute(P, 3)); geo.setAttribute("normal", new T.BufferAttribute(N, 3)); geo.setAttribute("color", new T.BufferAttribute(C, 3));
    geo.setIndex(new T.BufferAttribute(unpack(d.i, Uint16Array), 1));
    return new T.Mesh(geo, mat);
  };
})();
