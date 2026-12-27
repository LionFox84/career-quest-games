/* The games' sounds, made in code with the browser's own audio. Only the hammer and the theme tune are recordings
   (docs/ART_DIRECTION.md section 6).
   Loaded right after shared/core.js on every page. In this file:
     1. player(ctx, out)   the tools: a tone, something struck, a burst of air, a plucked string
     2. KIT.sfx            sound effects. Each one is fn(e, t, ...): e is the player, t is when to start
     3. BACK               background sound. KIT.background("port") changes it for one screen, KIT.background() goes back to
                           the game's own (GAME.background in the game's js/game.js)
     4. The theme tune     shared/theme.js. KIT.inPlace(false) plays it while the student is choosing, and no background is
                           heard. KIT.inPlace(true) stops it and lets the background play. KIT.go in shared/shell.js calls it
     5. Quieter while words are read aloud: KIT.duck(true or false), called by KIT.speak in shared/core.js
   Rules: a sound is never the only signal, nothing plays while the page is hidden, and each kind follows its own switch in
   the Sound menu (settings.sound for effects, settings.background for background sound, settings.music for music). */
(function () {
  const rnd = (a, b) => a + Math.random() * (b - a), pick = (l) => l[Math.floor(Math.random() * l.length)];
  const hz = (m) => 440 * Math.pow(2, (m - 69) / 12);   // m is a piano key number: 60 is middle C, 72 is one octave up

  /* ---------- The page's one audio player ----------
     kind is a switch in the Sound menu, "sound", "background", or "music". Gives null when that switch is off. */
  let actx = null;
  function audio(kind) {
    if (!KIT.store.s.settings[kind]) return null;
    if (!actx) {
      const C = window.AudioContext || window.webkitAudioContext;
      if (!C) return null;
      actx = new C();
      setup(actx);
    }
    /* Safari on an iPad or iPhone also pauses sound as "interrupted" (after the app was left and opened again), so wake it from any state but running */
    if (actx.state !== "running" && actx.resume && !document.hidden) { const p = actx.resume(); if (p && p.catch) p.catch(() => {}); }
    return actx;
  }
  /* Nothing plays while the student is on another tab */
  document.addEventListener("visibilitychange", () => {
    if (!actx) return;
    const p = document.hidden ? actx.suspend() : actx.resume();
    if (p && p.catch) p.catch(() => {});
  });

  /* ---------- Shared pieces, made once for each audio context ---------- */
  const caches = new WeakMap();
  function cache(ctx) {
    let c = caches.get(ctx);
    if (c) return c;
    const sr = ctx.sampleRate, len = sr * 4;
    const buf = (n, ch, fill) => { const b = ctx.createBuffer(ch, n, sr); for (let k = 0; k < ch; k++) fill(b.getChannelData(k)); return b; };
    const white = buf(len, 1, (d) => { for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; });
    const pink = buf(len, 1, (d) => {
      let a = 0, b = 0, c2 = 0;
      for (let i = 0; i < d.length; i++) { const w = Math.random() * 2 - 1; a = 0.99765 * a + w * 0.099046; b = 0.963 * b + w * 0.2965164; c2 = 0.57 * c2 + w * 1.0526913; d[i] = (a + b + c2 + w * 0.1848) * 0.2; }
      const f = Math.floor(sr * 0.05); /* blend the end into the start so the loop has no click */
      for (let i = 0; i < f; i++) { const k = i / f; d[d.length - f + i] = d[d.length - f + i] * (1 - k) + d[i] * k; }
    });
    const space = (sec, dark) => buf(Math.floor(sr * sec), 2, (d) => { let lp = 0; for (let i = 0; i < d.length; i++) { const k = i / d.length; lp += (Math.random() * 2 - 1 - lp) * (dark + (1 - dark) * (1 - k) * 0.6); d[i] = lp * Math.pow(1 - k, 2.6); } });
    c = { white, pink, room: space(0.45, 0.35), hall: space(1.7, 0.16), strings: new Map(), made: new Map() };
    caches.set(ctx, c);
    return c;
  }

  function player(ctx, out) {
    const c = cache(ctx), e = { ctx }, sends = {};
    const send = (name) => {
      if (!sends[name]) { const v = ctx.createConvolver(); v.buffer = c[name]; const g = ctx.createGain(); g.gain.value = name === "hall" ? 0.55 : 0.7; v.connect(g).connect(out); sends[name] = v; }
      return sends[name];
    };
    /* A volume knob with an optional place left to right and an optional echo */
    e.bus = (vol, o) => {
      o = o || {};
      const g = ctx.createGain(); g.gain.value = vol;
      let end = g;
      if (o.pan) { const p = ctx.createStereoPanner(); p.pan.value = o.pan; g.connect(p); end = p; }
      end.connect(out);
      if (o.wet) { const w = ctx.createGain(); w.gain.value = o.wet; end.connect(w).connect(send(o.space || "room")); }
      return g;
    };
    const shape = (g, t, vol, a, d, hold) => { vol = Math.max(vol, 0.0002); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + a); if (hold) g.gain.setValueAtTime(vol, t + a + hold); g.gain.exponentialRampToValueAtTime(0.0001, t + a + d); };
    /* One plain note. to: slide to this pitch. lp: soften above this pitch. hold: stay at full volume this long before fading */
    e.tone = (to, t, f, d, o) => {
      o = o || {};
      const s = ctx.createOscillator(), g = ctx.createGain();
      s.type = o.type || "sine"; s.frequency.setValueAtTime(f, t);
      if (o.to) s.frequency.exponentialRampToValueAtTime(o.to, t + (o.glide || d));
      if (o.detune) s.detune.value = o.detune;
      shape(g, t, o.vol || 0.1, o.a || 0.004, d, Math.min(o.hold || 0, d * 0.9));
      let last = s;
      if (o.lp) { const q = ctx.createBiquadFilter(); q.type = "lowpass"; q.frequency.value = o.lp; q.Q.value = o.q || 0.5; last.connect(q); last = q; }
      last.connect(g).connect(to); s.start(t); s.stop(t + (o.a || 0.004) + d + 0.03);
      return s;
    };
    /* Something struck: a group of fading tones. parts: [times the pitch, how loud, how long] */
    e.struck = (to, t, f, parts, vol, len) => parts.forEach(([m, a, d]) => { if (f * m < 15000) e.tone(to, t, f * m, d * (len || 1), { vol: vol * a, a: 0.0015 }); });
    /* A burst of air or scraping */
    e.air = (to, t, d, o) => {
      const s = ctx.createBufferSource(), q = ctx.createBiquadFilter(), g = ctx.createGain();
      s.buffer = o.pink ? c.pink : c.white; s.loop = true;
      q.type = o.type || "bandpass"; q.frequency.setValueAtTime(o.f, t); q.Q.value = o.q || 0.8;
      if (o.to) q.frequency.exponentialRampToValueAtTime(o.to, t + d);
      shape(g, t, o.vol, o.a || 0.002, d);
      s.connect(q).connect(g).connect(to); s.start(t, rnd(0, 3)); s.stop(t + (o.a || 0.002) + d + 0.03);
    };
    /* Steady air that swells and falls. steps: [time, how loud] */
    e.swell = (to, t, d, o, steps) => {
      const s = ctx.createBufferSource(), q = ctx.createBiquadFilter(), g = ctx.createGain();
      s.buffer = o.white ? c.white : c.pink; s.loop = true; q.type = o.type || "lowpass"; q.frequency.value = o.f; q.Q.value = o.q || 0.4;
      g.gain.setValueAtTime(0, t); steps.forEach(([k, v]) => g.gain.linearRampToValueAtTime(v, t + k * d)); g.gain.linearRampToValueAtTime(0, t + d);
      s.connect(q).connect(g).connect(to); s.start(t, rnd(0, 3)); s.stop(t + d + 0.02);
    };
    /* A plucked string (Karplus-Strong), worked out once for each note */
    e.pluck = (to, t, m, vol, o) => {
      o = o || {};
      const key = m + "/" + (o.soft || 0.5) + "/" + (o.ring || 1);
      let b = c.strings.get(key);
      if (!b) {
        const sr = ctx.sampleRate, N = sr / hz(m) - 0.5, n = Math.floor(N), frac = N - n, len = Math.floor(sr * 1.6 * (o.ring || 1));
        b = ctx.createBuffer(1, len, sr);
        const d = b.getChannelData(0), line = new Float32Array(n + 1); let lp = 0, prev = 0;
        for (let i = 0; i <= n; i++) { lp += (Math.random() * 2 - 1 - lp) * (o.soft || 0.5); line[i] = lp; }
        const keep = Math.pow(0.001, 1 / (hz(m) * 1.5 * (o.ring || 1)));
        for (let i = 0, p = 0; i < len; i++) {
          const a = line[p], nx = line[(p + 1) % (n + 1)], v = a * frac + nx * (1 - frac);
          const y = keep * (0.5 * v + 0.5 * prev); prev = v;
          d[i] = a; line[p] = y; p = (p + 1) % (n + 1);
        }
        let top = 0; for (let i = 0; i < len; i++) top = Math.max(top, Math.abs(d[i]));
        for (let i = 0; i < len; i++) d[i] = (d[i] / top) * Math.min(1, (len - i) / (sr * 0.08));
        c.strings.set(key, b);
      }
      const s = ctx.createBufferSource(), g = ctx.createGain(); s.buffer = b; g.gain.value = vol;
      s.connect(g).connect(to); s.start(t);
    };
    /* A sound worked out sample by sample. Three takes of each are kept, so a row of them never repeats exactly */
    e.made = (to, t, name, vol, make, rate) => {
      const key = name + "/" + Math.floor(rnd(0, 3));
      let b = c.made.get(key);
      if (!b) { const d = make(ctx.sampleRate); b = ctx.createBuffer(1, d.length, ctx.sampleRate); b.getChannelData(0).set(d); c.made.set(key, b); }
      const s = ctx.createBufferSource(), g = ctx.createGain(); s.buffer = b; s.playbackRate.value = rate || 1; g.gain.value = vol;
      s.connect(g).connect(to); s.start(t);
    };
    /* A recording from CLIPS */
    e.clip = (to, t, name, vol, rate) => {
      if (!clips[name]) return;   // not ready in the first moment of a page
      const s = ctx.createBufferSource(), g = ctx.createGain(); s.buffer = clips[name]; s.playbackRate.value = rate || 1; g.gain.value = vol;
      s.connect(g).connect(to); s.start(t);
    };
    return e;
  }

  /* ---------- Recordings ----------
     A hammer on wood: wood_hammer_01 and wood_hammer_02 from "100 CC0 metal and wood SFX" by rubberduck (CC0),
     https://opengameart.org/content/100-cc0-metal-and-wood-sfx, as small MP3s */
  const CLIPS = {
    wood1: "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lUxBTUU0LjBVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVX/+1DE9gAKxONB7BhxKV4cp72DDiRVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVV//tAxPyACszdNewgb2lKlmc89I3dVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVX/+xDE+IPIqI0tp7BnKAAAP8AAAARVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVQ==",
    wood2: "SUQzBAAAAAAAIlRTU0UAAAAOAAADTGF2ZjYzLjEuMTAyAAAAAAAAAAAAAAD/+0DAAAAAAAAAAAAAAAAAAAAAAABYaW5nAAAADwAAAAkAAAl2AGBgYGBgYGBgYGBgfHx8fHx8fHx8fHySkpKSkpKSkpKSkqioqKioqKioqKiovr6+vr6+vr6+vr7R0dHR0dHR0dHR0eTk5OTk5OTk5OTk9fX19fX19fX19fX//////////////wAAAABMYXZjNjMuMS4AAAAAAAAAAAAAAAAkBQAAAAAAAAAJdnnnOacAAAAAAP/7wMQAAAOMAzW0EAAjKqVpqzegAUgY1XITqAAAOCAIBiJw++sH3wQOLD5d/g+8QYPgISAAARBoRixy0AIcg4QNy7Dil889DMcBwUBqJGEigd7mEHpjBcYYAR0ZNTFAYwAsBiizVFcjAmAKmKcnKiPPafw6qEaTNeNeLIt40hijJ7FO4QVDEolsRhQTUwUhCgKWtbddyHIRFbm+aVjT1MH6jjpNMnHIinMqRirjyF1GySWNSqTvrDtFx+KliWawe1OGNNq1VqU48UqoMa3K12X/XtUkOczYi3J1H5WQzN34RhSwdhQxGI3cc8P7//3//78prX8ctfh/KpBTXCAAAAGcDAUAKwOZMOAbQu4sIgGUoae1FAGX0VRSWiFcEAy5ZckZuFWAlJdaygyh3V090ZizNXAljhKxT05AlDELMYxvPzHYdx3dwq3ua5qzvWdTmWWsuc5Xy+9l3fbW8O7y7n+u83+v/8tf3uW8tb//3rHfP1/91f4MFHy31EU7z1hgAAtTgZHL7m/GGFBYMEnLPbiKiFRdG1iMIfNobL3fe4mOLnQ3LFrPyW6eaUPsmjahUiidrb1ibupTpZWV1OoFKIwmjNYUxz1Lec+aguZ289ISdIM+6l5yNtelZ5zov+3zPptanigFe//r691jnhAAAArcImjSAuKSEhmxdBW5Dm3YLMOypUDnPRfPPERgYR1FiBi8rw6glLciDduw3dsKdYnJiVS2qtwY2gchQVKMp4rR4vkeoEKK6s4ZDCE5laXG8HGL8tsppRjUEHcGjRZKls3YMruEyToacmgCJwAASnwGBCESVzVMWWIMKrL8mEu0DGyruxbYlx1PzXQg5y4qVgIqi2qyeqhrWoqNdqSk8N43+tWEGM5MDhnM52H5dhqyIeQZRg7sQc6CaoqlwGDrMPAydYsYmuRFeygGLwAlHfgBXQAeL4A9CcBBiUKZxFpFgjlwLYT9mY15CjfV//tgxO+BEFj3Vv2sACG0nKpNl5pUJO1UstqdEECI0gUg1PK4R2ZpG2phnHJemDgxUbP4eerwywZEKuGFdb8/9DiuxZnDuKaAKvashx2IAAK0YEgyBAsqf8uCqqjAypm8sXOwddFWI2IC005+4jFrb/XFApYpZmmL7uReczxXk1CH7dI0Frcb/34hmobZhBBWzJsly2+bC4Uz2NsgR2tOiwFZWgAAq9wAgchcYEl+13oPQSWqaUh3bu2zTpY6EG34lGXtkceWTOPBwuTJhmOWRLZv4QEcMGw4Ya5/wBbJEKspZ87N7Ruv4YW297Sz/qkqiiMyzBHvFCBOcIYAAM2/AAADTqK4//tQxO+ADaDjTuy8a6GAFSnpp42sV/MacNRZFCjWsnWzaJUjezVqC7T1WIsFRPTiKx4qpUlZ9I1v1yI1D1RrRvemaxKv9RyLUKcihlkp1h8iSNT2y/I3W66QNUoQEFaGQzAEr98ACVTK0fGhqVK8VOlS3ylDzNZWLG4aFSIQnA6wcaWJzSPWpzMTTktDgFwywzKKB9kzO4VGCz+mukMpHVMFj8WMUWN19/dnr9VtAC3Cs5mRn/S/V6JTjSKrClahJyXiN0SYE38KgSU0jTjIVf/7UMTmgEr4309HmHLpVJtptYMOZVEdjBOKseWTqW775i0LKsYyY1VoSxWO+mqHj4my+Su5mPaIN+4ruld7f8GaWd/KIHhaVhAE99oABpCh4OA15AAwtVqd7stkQWdtqUpqzLtQSUSsArJkJWSdtqyG4glbp95UfpqG5n+Rm78PupSZ0dj7SyBOYoOcaxeY3339l1pwJYaIcSRzegDoYIIckotRfFSHAhQjqmISXVOI9tSDRfa82J1kl4FOpnlLH1XXiU7WyKTa9uPLkUUKwZz/+1DE7YAK3ONHrCRyaVgcqP2UDi2uRFD84xjqaC6RsSXnUgOKe3eGSbfYAADunAtDCBrBdhoAzS4mwpDTJo3LOpjxaSyKfHOLBGinilkqnBZJhKD+L4uau+DWCHtYdrXtHbQeSNu++WwZbbAQVGkBRf4WOlCmEvtPmOF4dRJcOj6BcyDzrRKPm0R8yA+GNgonveMGNVAuHFww7kzMKZ9NvJXFdcC1TEFNRTQuMFVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVV//tAxPSASiSrRewkbSlBlGh9hI3lVVVVVVVVVVVVVVX4QIgAMQLBmDIaXce8VAWFDSpMQU1FNC4wqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqr/+0DE9ABKEKM97BhPqSUT53zzDl2qqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqv/7MMT3gEi4bz3nsQqo8o9lNYYM7aqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqv/7EMTfA8IkDR0GLSAgAAA0gAAABKqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqq"
  };
  const clips = {};
  const decode = (ctx, mp3) => new Promise((ok, no) => ctx.decodeAudioData(Uint8Array.from(atob(mp3), (x) => x.charCodeAt(0)).buffer, ok, no));

  /* ---------- What things are made of ---------- */
  const MARIMBA = [[1, 1, 0.55], [3.93, 0.22, 0.12], [9.6, 0.07, 0.04]];
  const BELL = [[1, 1, 1.1], [2.01, 0.4, 0.7], [3.01, 0.18, 0.45], [5.4, 0.08, 0.2]];
  const WOOD = [[1, 1, 0.09], [2.3, 0.6, 0.06], [3.9, 0.4, 0.04], [6.1, 0.2, 0.02]];
  const TILE = [[1, 1, 0.07], [1.58, 0.7, 0.06], [2.44, 0.45, 0.045], [3.3, 0.25, 0.03]];
  const METAL = [[1, 1, 0.16], [1.47, 0.6, 0.12], [2.09, 0.5, 0.09]];
  const marimba = (e, to, t, m, vol) => { e.struck(to, t, hz(m), MARIMBA, vol); e.air(to, t, 0.012, { f: 1800, vol: vol * 0.35 }); };
  const bell = (e, to, t, m, vol, len) => e.struck(to, t, hz(m), BELL, vol, len);

  /* ---------- Sound effects ---------- */
  const F = {};
  /* The plain ones: something is put down, something small happens, something breaks */
  F.place = (e, t) => { const b = e.bus(1); e.tone(b, t, 300, 0.06, { type: "triangle", vol: 0.14, a: 0.01 }); e.tone(b, t + 0.015, 620, 0.04, { type: "square", vol: 0.025, a: 0.01 }); };
  F.pop = (e, t) => e.tone(e.bus(1), t, rnd(700, 900), 0.05, { vol: 0.1, a: 0.01 });
  F.crack = (e, t) => { const b = e.bus(1); e.swell(b, t, 0.3, { white: true, f: 1200, q: 1 }, [[0.01, 0.5]]); e.tone(b, t, 110, 0.19, { type: "square", vol: 0.05, a: 0.01 }); };
  F.tap = (e, t) => { const b = e.bus(0.11, { wet: 0.1 }); e.struck(b, t, 760, WOOD, 0.8, 0.55); e.air(b, t, 0.008, { f: 2600, vol: 0.3 }); };
  /* up: steps higher for right answers in a row. big: add bells, for the same streaks that get the big cheer */
  F.good = (e, t, up, big) => {
    const b = e.bus(0.13, { wet: 0.35 });
    [72, 76, 79].forEach((m, i) => marimba(e, b, t + i * 0.085, m + up, 0.75));
    bell(e, b, t + 0.255, 84 + up, 0.3, 0.7);
    if (big) { const h = e.bus(0.07, { wet: 0.6, space: "hall" }); [84, 88, 91, 96].forEach((m, i) => bell(e, h, t + 0.42 + i * 0.07, m + up, 0.6, 0.6)); }
  };
  F.bad = (e, t) => { const b = e.bus(0.13, { wet: 0.25 }); marimba(e, b, t, 64, 0.8); marimba(e, b, t + 0.17, 60, 0.75); };
  F.win = (e, t) => {
    const b = e.bus(0.12, { wet: 0.35 }), h = e.bus(0.055, { wet: 0.5, space: "hall" }), q = 0.14;
    [[0, 67], [1, 72], [2, 76], [3, 79], [4, 77], [5, 81], [6, 84], [8, 83], [9, 86], [10, 88]].forEach(([k, m]) => marimba(e, b, t + k * q, m, 0.75));
    [[0, [48, 55, 64]], [4, [53, 60, 69]], [8, [55, 62, 71]], [11, [48, 55, 64, 72]]].forEach(([k, l]) => l.forEach((m, i) => e.pluck(b, t + k * q + i * 0.012, m, 0.42)));
    [84, 88, 91, 96].forEach((m, i) => bell(e, h, t + (11 + i * 0.5) * q, m, 0.7, 1.3));
    for (let k = 0; k < 11; k++) e.air(b, t + k * q, 0.03, { type: "highpass", f: 6500, vol: k % 2 ? 0.05 : 0.09 });
  };

  /* Build-It Crew */
  F.tile = (e, t) => { const b = e.bus(0.13, { wet: 0.3 }); e.air(b, t, 0.07, { f: 900, to: 500, vol: 0.45, a: 0.02 }); e.struck(b, t + 0.08, rnd(1750, 2150), TILE, 0.7); e.struck(b, t + 0.08, 330, WOOD, 0.4, 0.7); };
  /* A house shaking for d seconds: a rumble high enough for a small speaker, rattling tiles, and creaking wood */
  F.rumble = (e, t, d) => {
    const b = e.bus(0.42, { wet: 0.2 });
    for (let k = 0; k < d * 9; k++) { const x = k / 9, v = Math.sin((Math.PI * x) / d); e.air(b, t + x, 0.12, { f: k % 2 ? 210 : 330, q: 1.1, vol: 0.15 + 0.75 * v, a: 0.03, pink: true }); if (k % 2) e.struck(b, t + x + rnd(0, 0.05), rnd(1700, 2600), TILE, 0.09 * v); }
    [0.15, 0.44, 0.71].forEach((k, i) => { const x = k * d; if (x + 0.3 > d) return; let y = 0, gap = 0.032; while (y < 0.34) { e.struck(b, t + x + y, 420 + i * 70 + y * 260, WOOD, 0.2, 0.7); y += gap; gap *= 0.955; } });
  };

  const TAU = 2 * Math.PI;
  /* A knock: a short burst of noise that rings a set of parts, worked out sample by sample.
     modes: [pitch, how loud, how long it rings] */
  const ring = (sr, sec, modes, hit, soft, crack) => {
    const n = Math.floor(sr * sec), out = new Float32Array(n), x = new Float32Array(n); let lp = 0;
    for (let i = 0; i < Math.min(n, sr * hit * 5); i++) { lp += (Math.random() * 2 - 1 - lp) * soft; x[i] = lp * Math.exp(-i / (sr * hit)); }
    modes.forEach(([f, a, d]) => { const w = (TAU * f * rnd(0.97, 1.03)) / sr, r = Math.exp(-1 / (sr * d)), k = 2 * r * Math.cos(w), b = a * Math.sin(w); let y1 = 0, y2 = 0; for (let i = 0; i < n; i++) { const y = k * y1 - r * r * y2 + b * x[i]; out[i] += y; y2 = y1; y1 = y; } });
    let top = 0; for (let i = 0; i < n; i++) { out[i] += x[i] * crack; top = Math.max(top, Math.abs(out[i])); }
    for (let i = 0; i < n; i++) out[i] = Math.tanh((out[i] / top) * 1.8) * Math.min(1, (n - i) / (sr * 0.01));
    return out;
  };
  const knock = (e, b, t) => e.made(b, t, "knock", 1.3, (sr) => ring(sr, 0.45, [[105, 0.6, 0.08], [168, 0.8, 0.075], [262, 1, 0.06], [410, 0.95, 0.045], [640, 0.8, 0.03], [980, 0.55, 0.018], [1520, 0.35, 0.012]], 0.0022, 0.55, 0.4), 1.21);
  /* A cordless drill: a motor that spins up, slows as the screw bites, then slips and clicks when the screw is tight */
  /* One turn of the motor's hum, worked out once, so a drill is quick to make on a slow computer */
  const HUM = 4096, humA = new Float32Array(HUM), humB = new Float32Array(HUM);
  [1, 0.75, 0.6, 0.34, 0.3, 0.2, 0.26, 0.12, 0.08].forEach((a, k) => { for (let i = 0; i < HUM; i++) { const x = (TAU * (k + 1) * i) / HUM + k * k; humA[i] += a * Math.sin(x); humB[i] += a * Math.cos(x); } });
  const motor = (sr, sec, bite, slip) => {
    const n = Math.floor(sr * (sec + slip * 0.05 + 0.12)), out = new Float32Array(n), base = rnd(300, 325); let ph = 0, sh = 0, lp = 0, lp2 = 0;
    for (let i = 0; i < n; i++) {
      const t = i / sr, on = Math.min(1, t / 0.13), off = t > sec ? Math.max(0, 1 - (t - sec) / (slip ? 0.05 * slip + 0.1 : 0.1)) : 1;
      const v = Math.pow(on, 0.7) * (1 - bite * Math.max(0, Math.min(1, (t - 0.15) / (sec - 0.15)))) * (slip ? 0.55 + 0.45 * off : off);
      ph += (base * v) / sr; sh += (27 * v) / sr;
      const wob = 1 + 0.28 * Math.sin(TAU * sh) + 0.14 * Math.sin(TAU * sh * 3);
      const m = 0.25 * Math.sin(TAU * sh * 2), at = Math.floor((ph % 1) * HUM), y = humA[at] * Math.cos(m) + humB[at] * Math.sin(m);
      const w = Math.random() * 2 - 1; lp += (w - lp) * 0.55; lp2 += (lp - lp2) * 0.12;
      out[i] = Math.tanh((y * 0.42 + (lp - lp2) * 0.85) * wob * 0.9) * 0.62 * Math.min(1, t / 0.02) * Math.min(1, off * 2) * (0.5 + 0.5 * on);
    }
    for (let k = 0; k < slip; k++) { const c = ring(sr, 0.045, [[480, 0.8, 0.01], [1250, 1, 0.009], [2300, 0.7, 0.007], [3700, 0.4, 0.005]], 0.0008, 0.9, 0.5), at = Math.floor(sr * (sec + 0.015 + k * 0.048)); for (let i = 0; i < c.length && at + i < n; i++) out[at + i] += c[i] * 0.75; }
    return out;
  };
  /* One tool works at a time: starting a drill or a hammer cuts off the one before it */
  let tool = null, hitAt = -9;
  const pickUp = (e, vol, o) => { if (tool) fade(tool, 0, 0.05); return (tool = e.bus(vol, o)); };
  const drill = (e) => pickUp(e, 0.095);
  /* A light tap to start the nail, then two full hits. When pieces go in quickly, each one gets a full hit */
  F.hammer = (e, t) => {
    const b = pickUp(e, 0.3, { wet: 0.1 }), quick = t - hitAt < 0.6; hitAt = t;
    (quick ? [[0, 1, "wood1"]] : [[0, 0.4, "wood1"], [0.24, 0.85, "wood2"], [0.52, 1, "wood1"]]).forEach(([x, v, name], i) => e.clip(b, t + x, name, v, (quick ? 1 : 0.95 + 0.04 * i) * rnd(0.98, 1.02)));
  };
  /* Knock the brace into place, then drive a screw until the drill clicks */
  F.drill = (e, t) => { const b = drill(e); knock(e, b, t); e.made(b, t + 0.18, "drill", 1, (sr) => motor(sr, 0.62, 0.3, 6)); };
  /* Knock, then two short bursts, for when many go in quickly */
  F.zip = (e, t) => { const b = drill(e); knock(e, b, t); [0.16, 0.56].forEach((y, i) => e.made(b, t + y, "zip", 1, (sr) => motor(sr, 0.24, 0.12, 0), i ? 1.06 : 1)); };

  /* Valley Grower */
  F.plant = (e, t) => { const b = e.bus(0.2, { wet: 0.15 }), f = rnd(430, 550); for (let k = 0; k < 7; k++) e.air(b, t + k * 0.016 + rnd(0, 0.01), 0.04, { f: rnd(500, 1300), q: 1.2, vol: rnd(0.25, 0.7) }); e.struck(b, t + 0.02, 170, WOOD, 0.5); e.tone(b, t + 0.2, f, 0.11, { to: f * 2, vol: 0.4, a: 0.01 }); };
  /* Sprinklers for d seconds */
  F.water = (e, t, d) => {
    const b = e.bus(0.15, { wet: 0.25 });
    e.swell(b, t, d, { type: "bandpass", f: 3600, q: 0.5 }, [[0.1, 0.13], [0.85, 0.12]]);
    for (let x = 0.05; x < d - 0.2; x += 0.135) e.air(b, t + x, 0.055, { type: "highpass", f: 3400, vol: 0.62, a: 0.006 });
    for (let k = 0; k < d * 8.5; k++) { const f = rnd(700, 1500); e.tone(b, t + rnd(0.1, d), f, rnd(0.03, 0.06), { to: f * 1.7, vol: rnd(0.2, 0.55), a: 0.003 }); }
  };
  F.crate = (e, t) => { const b = e.bus(0.26, { wet: 0.2 }); e.struck(b, t, rnd(150, 175), [[1, 1, 0.16], [2.1, 0.8, 0.1], [3.7, 0.6, 0.06], [6.4, 0.35, 0.03]], 0.8); e.air(b, t, 0.03, { f: 900, vol: 0.6 }); [0.09, 0.15].forEach((y) => e.struck(b, t + y, rnd(420, 560), WOOD, 0.22, 0.7)); };
  /* A ship's horn, one short and one long. It waits for the right-answer chime to finish */
  F.horn = (e, t) => {
    const b = e.bus(0.08, { wet: 0.5, space: "hall" });
    [[0.75, 0.5], [1.5, 1.5]].forEach(([x, d]) => [146.8, 220, 293.7].forEach((f, i) => [-5, 5].forEach((dt) => { const s = e.tone(b, t + x, f * 0.985, d, { type: "sawtooth", vol: 0.22 / (i + 1), a: 0.12, hold: d * 0.7, lp: 950, detune: dt }); s.frequency.linearRampToValueAtTime(f, t + x + 0.15); })));
  };

  /* Signal Squad */
  /* One code light. The bigger the light's value, the lower its note */
  F.light = (e, t, on, value) => {
    const b = e.bus(0.24, { wet: 0.25 }), m = [79, 76, 72, 67, 64, 60][Math.min(5, Math.round(Math.log2(value)))];
    if (!on) { e.tone(b, t, hz(m), 0.12, { type: "triangle", vol: 0.4, to: hz(m - 5) }); e.struck(b, t, 1000, WOOD, 0.22, 0.3); return; }
    e.tone(b, t, hz(m), 0.2, { type: "triangle", vol: 0.55, a: 0.006 }); e.tone(b, t, hz(m) * 2, 0.13, { type: "square", vol: 0.08, a: 0.006, lp: 3000 }); e.tone(b, t + 0.05, hz(m + 12), 0.16, { vol: 0.2 }); e.struck(b, t, 1300, WOOD, 0.25, 0.3);
  };
  /* The robot moves one square. turn: it changed direction, so the motor whirs longer and higher */
  let odd = false;
  F.step = (e, t, turn) => {
    const b = e.bus(0.27, { wet: 0.2 }); odd = !odd;
    if (turn) e.tone(b, t, 300, 0.24, { type: "sawtooth", to: 560, vol: 0.22, a: 0.03, hold: 0.15, lp: 1500 });
    else e.tone(b, t, odd ? 220 : 260, 0.13, { type: "sawtooth", to: odd ? 330 : 390, vol: 0.24, a: 0.015, hold: 0.07, lp: 1300 });
    const x = turn ? 0.25 : 0.13;
    e.air(b, t + x, 0.02, { f: 2200, vol: 0.35 }); e.struck(b, t + x, 520, WOOD, 0.35, 0.5);
  };
  F.arrive = (e, t) => { const b = e.bus(0.27, { wet: 0.2 }); [79, 84, 91].forEach((m, i) => e.tone(b, t + i * 0.12, hz(m), 0.12, { type: "square", vol: 0.2, lp: 2600 })); };
  F.bump = (e, t) => { const b = e.bus(0.24, { wet: 0.25 }); e.struck(b, t, 210, WOOD, 0.9, 1.3); e.tone(b, t, 330, 0.24, { to: 130, vol: 0.6 }); for (let k = 0; k < 6; k++) e.tone(b, t + 0.13 + k * 0.075, k % 2 ? 330 : 420, 0.075, { to: k % 2 ? 420 : 330, type: "triangle", vol: 0.3 * Math.pow(0.72, k), a: 0.008 }); };

  /* Clinic Rush */
  F.door = (e, t) => { const b = e.bus(0.17, { wet: 0.35 }); e.air(b, t, 0.45, { f: 700, to: 2300, q: 0.7, vol: 0.4, a: 0.14, pink: true }); e.struck(b, t + 0.55, 260, WOOD, 0.4); bell(e, b, t + 0.62, 76, 0.5, 0.9); bell(e, b, t + 0.86, 72, 0.5, 1); };
  /* A pen checks off a chart, then three bells. It waits for the right-answer chime to finish */
  F.chart = (e, t) => { t += 0.6; const b = e.bus(0.18, { wet: 0.3 }); e.air(b, t, 0.08, { f: 3000, to: 2200, q: 1.4, vol: 0.5, a: 0.02 }); e.air(b, t + 0.12, 0.17, { f: 2300, to: 4600, q: 1.4, vol: 0.6, a: 0.04 }); e.struck(b, t + 0.42, 300, WOOD, 0.4); [77, 81, 84].forEach((m, i) => bell(e, b, t + 0.48 + i * 0.12, m, 0.42, 0.9)); };

  /* Order Up! */
  /* Food goes on a hot grill or pan: one hiss that dies down, with small spits of oil */
  F.sizzle = (e, t) => { const b = e.bus(0.12, { wet: 0.12 }); e.air(b, t, 0.95, { type: "highpass", f: 3400, to: 2500, vol: 0.55, a: 0.03 }); e.air(b, t, 0.5, { f: 1500, q: 0.6, vol: 0.3, a: 0.02, pink: true }); for (let k = 0; k < 9; k++) e.air(b, t + rnd(0.08, 0.85), 0.012, { f: rnd(2600, 5200), q: 2, vol: rnd(0.3, 0.7) }); };
  /* The blender runs for a moment and spins down */
  F.whirr = (e, t) => { const b = e.bus(0.14, { wet: 0.15 }); [1, 2.02, 3].forEach((m, i) => { const s = e.tone(b, t, 118 * m, 0.95, { type: "sawtooth", vol: 0.3 / (i + 1), a: 0.08, hold: 0.55, lp: 1500 }); s.frequency.linearRampToValueAtTime(205 * m, t + 0.18); s.frequency.setValueAtTime(205 * m, t + 0.62); s.frequency.linearRampToValueAtTime(90 * m, t + 1); }); e.air(b, t, 0.8, { f: 1900, q: 0.8, vol: 0.25, a: 0.08 }); };
  /* A pizza slides onto the stone */
  F.oven = (e, t) => { const b = e.bus(0.17, { wet: 0.25 }); e.air(b, t, 0.24, { f: 900, to: 520, q: 0.9, vol: 0.6, a: 0.05 }); e.struck(b, t + 0.25, 210, WOOD, 0.7); e.air(b, t + 0.3, 0.7, { type: "lowpass", f: 420, vol: 0.5, a: 0.2, pink: true }); };
  /* The food truck pulls away, and then rolls up and stops */
  F.drive = (e, t) => { const b = e.bus(0.085, { wet: 0.2 }); [[0, 1, 62, 118, 0.6], [1.15, 1.45, 112, 54, 0.6]].forEach(([x, d, f, to, vol]) => { [1, 2.01, 3.02].forEach((m, i) => e.tone(b, t + x, f * m, d, { type: "sawtooth", to: to * m, vol: vol / (i + 1), a: 0.18, hold: d * 0.6, lp: 620 })); e.air(b, t + x, d, { f: 420, q: 0.6, vol: 0.4, a: 0.2, pink: true }); }); e.air(b, t + 2.55, 0.22, { type: "highpass", f: 3000, vol: 0.35, a: 0.02 }); };
  /* "Order up!": two taps on a counter bell */
  F.orderup = (e, t) => { const b = e.bus(0.13, { wet: 0.3 }); [0, 0.16].forEach((x, i) => { bell(e, b, t + x, 93, i ? 0.75 : 0.5, 0.8); e.air(b, t + x, 0.008, { f: 5200, vol: 0.25 }); }); };

  /* Everything goes through one of three volume knobs, so all can drop while words are read aloud */
  let knobs = null, fx = null, talking = false;
  const QUIET = { sound: 0.5, background: 0.2, music: 0.2 };
  function setup(ctx) {
    knobs = {};
    Object.keys(QUIET).forEach((k) => { knobs[k] = ctx.createGain(); knobs[k].gain.value = talking ? QUIET[k] : 1; knobs[k].connect(ctx.destination); });
    fx = player(ctx, knobs.sound);
    Object.keys(CLIPS).forEach((k) => decode(ctx, CLIPS[k]).then((b) => { clips[k] = b; }, () => {}));
  }
  const fade = (g, to, sec) => { const now = g.context.currentTime; g.gain.cancelScheduledValues(now); g.gain.setValueAtTime(g.gain.value, now); g.gain.linearRampToValueAtTime(to, now + sec); };
  KIT.duck = (on) => { if (talking === on) return; talking = on; if (knobs) Object.keys(QUIET).forEach((k) => fade(knobs[k], on ? QUIET[k] : 1, on ? 0.3 : 0.6)); };

  /* The same effect twice within a few hundredths of a second (a whole floor of tiles at once) plays once */
  const GAP = 0.045, last = {};
  function play(name, ...more) {
    const ctx = audio("sound");
    if (!ctx) return;
    const t = ctx.currentTime + 0.005;
    if (t - last[name] < GAP) return;
    last[name] = t;
    F[name](fx, t, ...more);
  }
  Object.keys(F).forEach((name) => { KIT.sfx[name] = (...more) => play(name, ...more); });

  /* Right answers in a row: the chime climbs a scale. The chime is asked for before or after KIT.streak counts the answer,
     depending on the screen, so it waits until this moment's code is done and then looks at the count. A chime that is not
     for a counted answer (planting, a loan) stays at the first note. */
  const CLIMB = [0, 0, 2, 4, 5, 7, 9, 11, 12];
  let row = null;
  KIT.onStreak = (n) => { row = { n, at: performance.now() }; };
  KIT.sfx.good = () => { Promise.resolve().then(() => {
    const n = row && performance.now() - row.at < 60 ? row.n : 0;
    row = null;
    play("good", CLIMB[Math.min(n, CLIMB.length - 1)], KIT.bigStreak(n));
  }); };

  /* ---------- Background sound ---------- */
  const L = {};
  /* Things that happen now and then. gap: the shortest and longest wait. first: when it starts */
  const now_then = (gap, first, fn) => { let next = null; return (from, to) => { if (next === null) next = from + first; while (next < to) { if (next >= from) fn(next); next += rnd(gap[0], gap[1]); } }; };
  const all = (...l) => (from, to) => l.forEach((f) => f(from, to));

  const BIRDS = [
    (e, b, t) => { const n = pick([2, 3, 3, 4]); for (let k = 0; k < n; k++) e.tone(b, t + k * 0.17, 3300, 0.09, { to: 2500, vol: 0.35, a: 0.012 }); },
    (e, b, t) => { const n = Math.round(rnd(6, 11)); for (let k = 0; k < n; k++) e.tone(b, t + k * 0.062, k % 2 ? 4100 : 3500, 0.045, { to: k % 2 ? 3700 : 3900, vol: 0.2 + 0.015 * k, a: 0.008 }); },
    (e, b, t) => { e.tone(b, t, 2350, 0.22, { to: 2900, vol: 0.3, a: 0.04 }); e.tone(b, t + 0.3, 2250, 0.34, { to: 2100, vol: 0.32, a: 0.04 }); },
    (e, b, t) => { [2700, 3200, 2900, 3600].forEach((f, k) => e.tone(b, t + k * 0.12, f, 0.1, { to: f * rnd(0.85, 1.2), vol: 0.26, a: 0.015 })); }
  ];
  /* near: no echo, and no bird that says the same thing twice in a row, which sounds like one */
  const birds = (e, vol, gap, first, near) => { const spots = [-0.7, -0.25, 0.3, 0.75].map((pan, i) => e.bus(vol * (i % 2 ? 0.6 : 1), { pan, wet: near ? 0 : 0.6, space: "hall" })); return now_then(gap, first, (t) => { const i = Math.floor(rnd(0, 4)); BIRDS[i](e, spots[i], t); if (!near && Math.random() < 0.4) BIRDS[i](e, spots[i], t + rnd(0.7, 1.1)); }); };
  const cluck = (e, b, t, long) => { const f = rnd(430, 520), d = long ? 0.28 : 0.07; [1, 2.1].forEach((m, i) => e.tone(b, t, f * m, d, { type: "sawtooth", to: f * m * (long ? 1.35 : 0.72), vol: 0.32 / (i + 1), a: long ? 0.05 : 0.008, lp: 1700, q: 3 })); };
  const hens = (e) => { const b = e.bus(0.085, { pan: 0.45, wet: 0.2 }); return now_then([5, 10], 2.2, (t) => { const n = Math.round(rnd(2, 5)); for (let k = 0; k < n; k++) cluck(e, b, t + k * rnd(0.2, 0.26), false); if (Math.random() < 0.5) cluck(e, b, t + n * 0.25, true); }); };

  L.farm = (e) => all(birds(e, 0.055, [1.3, 4], 0.5), hens(e));
  L.yard = (e) => {
    const far = e.bus(0.02, { pan: -0.6, wet: 0.9, space: "hall" }), saw = e.bus(0.04, { pan: 0.6, wet: 0.8, space: "hall" });
    return all(birds(e, 0.04, [2.5, 6], 2.6),
      now_then([5.5, 9], 0.8, (t) => { const n = Math.round(rnd(3, 5)); for (let k = 0; k < n; k++) { e.struck(far, t + k * 0.36, 340, WOOD, 0.8); e.struck(far, t + k * 0.36, 2100, METAL, 0.1); } }),
      now_then([9, 14], 4.4, (t) => { for (let k = 0; k < 6; k++) e.air(saw, t + k * 0.32, 0.2, { f: k % 2 ? 1500 : 2100, to: k % 2 ? 2000 : 1500, q: 1.6, vol: 0.6, a: 0.06 }); }));
  };
  L.port = (e) => {
    const sea = e.bus(0.055), foam = e.bus(0.03, { pan: 0.3 }), sky = e.bus(0.08, { pan: -0.4, wet: 0.9, space: "hall" }), buoy = e.bus(0.045, { pan: 0.65, wet: 0.8, space: "hall" });
    return all(now_then([3.4, 4.6], 0, (t) => { e.swell(sea, t, 7, { type: "bandpass", f: 480, q: 0.35 }, [[0.4, 1], [0.6, 0.6]]); e.swell(foam, t + 2.2, 4, { type: "bandpass", f: 2600, q: 0.4 }, [[0.25, 0.8]]); }),
      now_then([4, 8], 1.4, (t) => { const n = pick([2, 3, 4]); for (let k = 0; k < n; k++) { const s = e.tone(sky, t + k * 0.42, 950, 0.3, { type: "sawtooth", vol: 0.35, a: 0.05, lp: 2600, q: 2 }); s.frequency.linearRampToValueAtTime(1450, t + k * 0.42 + 0.09); s.frequency.linearRampToValueAtTime(900, t + k * 0.42 + 0.33); } }),
      now_then([5, 8], 3, (t) => { bell(e, buoy, t, 69, 0.6, 1); bell(e, buoy, t + 0.7, 69, 0.35, 1); }));
  };
  L.computer = (e) => {
    const pad = e.bus(0.05, { wet: 0.3, space: "hall" }), blip = [-0.6, 0.5].map((pan) => e.bus(0.026, { pan, wet: 0.7, space: "hall" }));
    let chord = 0;
    return all(
      now_then([6, 6], 0, (t) => { [[48, 55, 64], [45, 52, 60], [53, 57, 64], [50, 57, 65]][chord++ % 4].forEach((m, i) => [-4, 4].forEach((d) => e.tone(pad, t, hz(m), 4.4, { type: "triangle", vol: 0.12, a: 2, hold: 1.6, lp: 1100, detune: d + i }))); }),
      now_then([1.1, 3.4], 1, (t) => { const n = pick([1, 2, 3, 5]), b = pick(blip); for (let k = 0; k < n; k++) e.tone(b, t + k * 0.11, hz(pick([72, 74, 76, 79, 81, 84])), 0.09, { type: "square", vol: 0.5, lp: 2400, a: 0.006 }); }));
  };
  L.clinic = (e) => {
    const tank = e.bus(0.05, { pan: 0.5, wet: 0.3 }), far = e.bus(0.026, { pan: -0.6, wet: 1, space: "hall" }), hall = e.bus(0.013, { pan: -0.2, wet: 0.9, space: "hall" });
    return all(
      now_then([0.9, 2.6], 0.4, (t) => { const n = Math.round(rnd(3, 8)); for (let k = 0; k < n; k++) { const f = rnd(330, 620); e.tone(tank, t + k * rnd(0.05, 0.09), f, 0.05, { to: f * 1.6, vol: rnd(0.2, 0.5), a: 0.006 }); } }),
      now_then([9, 15], 2.5, (t) => { bell(e, far, t, 79, 0.6, 0.9); bell(e, far, t + 0.35, 75, 0.6, 1); }),
      now_then([8, 13], 5, (t) => { for (let k = 0; k < 6; k++) { e.struck(hall, t + k * 0.52, 190, WOOD, 0.35 + 0.08 * k); e.air(hall, t + k * 0.52, 0.03, { f: 800, vol: 0.2 }); } }));
  };

  /* Plays everything in a list once, in a mixed order, before anything comes back */
  const in_turn = (list) => { let left = []; return (...a) => { if (!left.length) left = [...list].sort(() => Math.random() - 0.5); left.pop()(...a); }; };

  /* Order Up!'s three places. Chris took out the people talking, the claps, the crates, and the music box, and then the
     echo on the birds (2026-12-26) */
  L.market = (e) => birds(e, 0.045, [2, 5], 0.6, true);

  /* The ballpark's organ, far away, and nothing else. Each tune is a list of [piano keys, when, how long], counted in
     beats, after the length of one beat in seconds. Two are old songs that anyone may use: "Take Me Out to the Ball Game"
     (1908) and "Shave and a Haircut" (1899). The rest were written for this game. */
  const ORGAN = [
    [0.24, [[60], 0, 1], [[64], 1, 1], [[67], 2, 1], [[72], 3, 1], [[67], 4, 1], [[72], 5, 3]],
    [0.27, [[60], 0, 2], [[72], 2, 1], [[69], 3, 1], [[67], 4, 1], [[64], 5, 1], [[67], 6, 3], [[62], 9, 3], [[60], 12, 2], [[72], 14, 1], [[69], 15, 1], [[67], 16, 1], [[64], 17, 1], [[67], 18, 4]],
    [0.2, [[67, 72], 0, 2], [[67], 2, 1], [[67], 3, 1], [[69], 4, 2], [[67], 6, 2], [[71, 74], 10, 2], [[72, 76], 12, 3]],
    /* Climbs a step at a time, faster and faster */
    [0.1, [[60, 64], 0, 4], [[61, 65], 5, 4], [[62, 66], 10, 3], [[63, 67], 14, 3], [[64, 68], 18, 2], [[65, 69], 21, 2], [[66, 70], 24, 1.5], [[67, 71], 26, 1.5], [[68, 72], 28, 1.5], [[69, 73], 30, 1.5], [[67, 72, 76], 32, 9]],
    /* Two slow, three quick, and then the same a little higher */
    [0.2, [[60, 64, 67], 0, 1.4], [[60, 64, 67], 2, 1.4], [[60, 64, 67], 4, 0.8], [[60, 64, 67], 5, 0.8], [[60, 64, 67], 6, 1.4], [[62, 65, 69], 9, 1.4], [[62, 65, 69], 11, 1.4], [[62, 65, 69], 13, 0.8], [[62, 65, 69], 14, 0.8], [[64, 67, 72], 15, 3]],
    /* Low and high by turns, with a run up to the end */
    [0.19, [[48], 0, 1], [[64, 67], 1, 1], [[55], 2, 1], [[64, 67], 3, 1], [[53], 4, 1], [[65, 69], 5, 1], [[55], 6, 1], [[65, 71], 7, 1], [[67], 8, 1], [[69], 9, 1], [[71], 10, 1], [[72], 11, 1], [[74], 12, 1], [[64, 67, 76], 13, 1], [[64, 67, 72], 15, 3]]
  ];
  L.ballpark = (e) => {
    const organ = e.bus(0.028, { pan: 0.4, wet: 0.9, space: "hall" });
    /* All six fit in the ballpark's longer loop, once each */
    return now_then([11.8, 12.1], 2, in_turn(ORGAN.map(([beat, ...notes]) => (t) => notes.forEach(([keys, at, long]) => keys.forEach((m) => [1, 2].forEach((x) => {
      const d = long * beat; e.tone(organ, t + at * beat, hz(m) * x, d * 0.84, { type: "triangle", vol: 0.4 / x / Math.sqrt(keys.length), a: 0.02, hold: d * 0.5 });
    }))))));
  };

  /* The fair's organ tunes, in simple versions: one line of tune over a few low notes. All three are old enough that anyone
     may use them. tune: [piano key, beats], with 0 for a rest. low: the piano keys under each beat. end: the last chord */
  const CHORDS = { G: [55, 59, 62], C: [48, 64, 67], D7: [50, 60, 66], F: [53, 60, 69], G7: [55, 59, 65], Am: [57, 60, 64] };
  const waltz = (bars) => bars.split(" ").flatMap((name) => { const [one, ...rest] = CHORDS[name]; return [[one], rest, rest]; });
  const FAIR = [
    /* "Entry of the Gladiators," the circus march by Julius Fučík (1897), twice through */
    { beat: 0.25, times: 2,
      tune: [[79, 1], [78, 1], [77, 0.5], [78, 0.5], [77, 0.5], [76, 0.5], [75, 1], [74, 1], [73, 1], [74, 1],
        [76, 1], [75, 1], [74, 0.5], [75, 0.5], [74, 0.5], [73, 0.5], [72, 1], [71, 1], [70, 1], [71, 1],
        [74, 1], [72, 0.5], [72, 0.5], [68, 1], [69, 1], [74, 1], [72, 0.5], [72, 0.5], [68, 1], [69, 1],
        [66, 0.5], [67, 0.5], [68, 0.5], [69, 0.5], [70, 0.5], [71, 0.5], [72, 0.5], [73, 0.5], [74, 0.5], [75, 0.5], [76, 0.5], [77, 0.5], [76, 1], [74, 1]],
      low: [55, 59, 50, 59, 55, 59, 50, 59, 55, 59, 50, 59, 55, 59, 50, 59, 57, 60, 50, 60, 57, 60, 50, 60, 60, 59, 57, 55, 54, 52, 50, 50].map((m) => [m]),
      end: [55, 71, 79] },
    /* "Over the Waves," the trapeze waltz, by Juventino Rosas of Mexico (1888) */
    { beat: 0.25, times: 1,
      tune: [[71, 3], [70, 1], [71, 1], [74, 1], [79, 4], [78, 1], [79, 1], [81, 1], [79, 1], [78, 1], [79, 1], [71, 1], [74, 1], [78, 3], [0, 3],
        [72, 3], [71, 1], [72, 1], [74, 1], [78, 4], [77, 1], [78, 1], [79, 1], [78, 1], [77, 1], [78, 1], [72, 1], [78, 1], [71, 3], [0, 3]],
      low: waltz("G G G G G G D7 D7 Am Am D7 D7 D7 D7 G G"),
      end: [55, 71, 79] },
    /* "Daisy Bell," the bicycle song, by Harry Dacre (1892), with a short ending of its own */
    { beat: 0.25, times: 1,
      tune: [[79, 3], [76, 3], [72, 3], [67, 3], [69, 1], [71, 1], [72, 1], [69, 2], [72, 1], [67, 5], [0, 1],
        [74, 3], [79, 3], [76, 3], [72, 3], [69, 1], [71, 1], [72, 1], [74, 2], [76, 1], [74, 5], [0, 1]],
      low: waltz("C C C C F F C C G7 G7 C C D7 D7 G7 G7"),
      end: [48, 64, 72] }
  ];
  const organ = (e, b, { beat, times, tune, low, end }) => (t0) => {
    const pipe = (t, m, d, vol) => { e.tone(b, t, hz(m), d, { type: "triangle", vol, a: 0.018, hold: d * 0.55 }); e.tone(b, t, hz(m) * 2, d, { vol: vol * 0.35, a: 0.018, hold: d * 0.55 }); };
    let t = t0;
    for (let k = 0; k < times; k++) {
      low.forEach((keys, i) => keys.forEach((m) => pipe(t + i * beat, m, beat * 0.5, (keys.length > 1 ? 0.1 : i % 2 && times > 1 ? 0.14 : 0.22))));
      tune.forEach(([m, n]) => { if (m) pipe(t, m, n * beat * 0.82, 0.4); t += n * beat; });
    }
    end.forEach((m, i) => pipe(t, m, beat * 3, i === end.length - 1 ? 0.4 : 0.2));
  };

  /* One organ tune at a time, each once before any comes back. In the quiet after it, birds, and one carnival game at a
     time: a prize wheel, a strongman bell, a ring toss, bottles knocked down, and a winner's bell */
  L.fair = (e) => {
    const at = (vol, pan) => e.bus(vol, { pan, wet: 0.12 }), wheel = at(0.026, -0.5), tower = at(0.011, 0.55), rings = at(0.018, -0.15), stand = at(0.021, 0.25), prize = at(0.012, -0.4);
    const ding = (b, t, m, vol, len) => bell(e, b, t, m, vol, len), band = e.bus(0.0155, { pan: -0.2, wet: 0.2 });
    const games = in_turn([
      (t) => { let w = 0; for (let k = 0; k < 17; k++) { e.struck(wheel, t + w, 880, WOOD, 0.6); w += 0.055 + 0.0009 * k * k; } ding(prize, t + w + 0.15, 91, 0.7, 0.8); },
      (t) => { e.struck(stand, t, 130, WOOD, 0.9, 1.5); e.tone(tower, t + 0.08, 330, 0.42, { to: 1300, vol: 0.22, a: 0.03 }); ding(tower, t + 0.55, 88, 1, 1.5); },
      (t) => { const n = Math.round(rnd(3, 5)); let w = 0; for (let k = 0; k < n; k++) { e.struck(rings, t + w, rnd(2100, 2900), TILE, 0.8 - 0.13 * k, 1.6); e.struck(rings, t + w, 1650, METAL, 0.25); w += 0.24 - 0.035 * k; } },
      (t) => { e.struck(stand, t, 210, WOOD, 0.9, 1.4); for (let k = 0; k < 6; k++) e.struck(stand, t + 0.09 + k * rnd(0.06, 0.1), rnd(320, 620), WOOD, 0.55 - 0.05 * k, 1.2); },
      (t) => [0, 0.17, 0.34].forEach((x, k) => ding(prize, t + x, 86, k === 2 ? 1 : 0.7, 0.9))
    ]);
    return all(now_then([36, 36], 1, in_turn(FAIR.map((song) => organ(e, band, song)))), birds(e, 0.045, [6, 10], 3.5, true),
      now_then([3.6, 5.2], 19, (t) => { if (t % 36 > 18.5 && t % 36 < 34) games(t); }));
  };

  /* ---------- Playing the background ----------
     A background is worked out once into LOOP seconds of sound (LONG for the ones that need more) and then repeats,
     which costs a student's laptop almost nothing while it plays. What still rings at the end is mixed into the start, so the repeat has no seam.
     How loud each one plays was set by measuring it, well under the effects. */
  const LOOP = 48, LONG = { ballpark: 72, fair: 108 }, TAIL = 8, LEVEL = { farm: 3.71, yard: 3.83, port: 1.15, computer: 1.3, clinic: 4.85, market: 4.5, ballpark: 2.6, fair: 4.5 };
  const made = {};
  function make(name) {
    const C = window.OfflineAudioContext || window.webkitOfflineAudioContext;
    const loop = LONG[name] || LOOP;
    let c;
    try { c = new C(2, 22050 * (loop + TAIL), 22050); } catch (e) { c = new C(2, 44100 * (loop + TAIL), 44100); }   // older Safari has no 22050
    const g = c.createGain(); g.gain.value = LEVEL[name]; g.connect(c.destination);
    L[name](player(c, g))(0, loop);
    return new Promise((ok) => { c.oncomplete = (ev) => ok(ev.renderedBuffer); c.startRendering(); }).then((all) => {
      const n = loop * all.sampleRate, b = c.createBuffer(2, n, all.sampleRate);
      for (let ch = 0; ch < 2; ch++) { const from = all.getChannelData(ch), to = b.getChannelData(ch); to.set(from.subarray(0, n)); for (let i = n; i < from.length; i++) to[i - n] += from[i]; }
      return b;
    });
  }

  const home = KIT.GAME.background || null;
  let want = home, on = null, awake = false, inside = false;   // inside: the student is in a job or a mini game, not choosing one
  function tune() {
    const name = awake && inside && KIT.store.s.settings.background ? want : null;
    if (on && on.name === name) return;
    if (on) { const old = on; on = null; old.stop(); }
    const ctx = name && audio("background");
    if (!ctx) return;
    const g = ctx.createGain(), me = (on = { name, src: null, stop() { fade(g, 0, 0.8); setTimeout(() => { if (me.src) me.src.stop(); g.disconnect(); }, 900); } });
    g.gain.value = 0; g.connect(knobs.background);
    (made[name] = made[name] || make(name)).then((buf) => {
      if (on !== me) return;
      me.src = ctx.createBufferSource(); me.src.buffer = buf; me.src.loop = true; me.src.connect(g); me.src.start();
      fade(g, 1, 2);
    });
  }
  KIT.background = (name) => { want = name || home; tune(); };

  /* ---------- The theme tune ----------
     It plays on the Career Phone and on the screens for choosing in each game. It is a recording in its own file, which is
     loaded the first time it plays. The file has a little extra sound at both ends, so the repeat points are inside it and
     there is no gap. */
  KIT.songs = {};
  const THEME = document.currentScript.src.replace(/sounds\.js.*$/, "theme.js"), KEEP = "cteGames.tune";
  let ready = null, playing = null;
  const load = (ctx) => new Promise((ok, no) => {
    const el = document.createElement("script"); el.src = THEME; el.onload = ok; el.onerror = no;
    document.head.append(el);
  }).then(() => decode(ctx, KIT.songs.theme.mp3)).then((buf) => ({ s: KIT.songs.theme, buf }));
  /* From the Career Phone to a game and back is a new page. The tune goes on from where it was, if that was a moment ago */
  let left = null;
  try { left = JSON.parse(sessionStorage.getItem(KEEP)); sessionStorage.removeItem(KEEP); } catch (e) {}
  if (left && !(Math.abs(Date.now() - left.when) < 15000)) left = null;
  window.addEventListener("pagehide", () => { if (playing && playing.src) try { sessionStorage.setItem(KEEP, JSON.stringify({ at: playing.at(), when: Date.now() })); } catch (e) {} });
  function music() {
    const yes = awake && !inside && KIT.store.s.settings.music;
    if (!!playing === !!yes) return;
    if (playing) { const old = playing; playing = null; old.stop(); return; }
    const ctx = audio("music");
    if (!ctx) return;
    const g = ctx.createGain(), me = (playing = { src: null, stop() { fade(g, 0, 0.5); setTimeout(() => { if (me.src) me.src.stop(); g.disconnect(); }, 600); } });
    g.gain.value = 0; g.connect(knobs.music);
    ready = ready || load(ctx);
    ready.then(({ s, buf }) => {
      if (playing !== me) return;
      const src = (me.src = ctx.createBufferSource()), from = left ? left.at % s.length : 0, t0 = ctx.currentTime; left = null;
      me.at = () => (from + ctx.currentTime - t0) % s.length;
      src.buffer = buf; src.loop = true; src.loopStart = s.start; src.loopEnd = s.start + s.length;
      src.connect(g); src.start(0, s.start + from); fade(g, s.volume, 0.4);
    }, () => {});   // no music is fine, the page works without it
  }
  KIT.inPlace = (yes) => { inside = yes; tune(); music(); };

  KIT.soundChanged = () => { tune(); music(); };   // a switch in the Sound menu changed
  /* Browsers allow sound only after the student does something on the page */
  const wake = () => { ["pointerdown", "keydown"].forEach((k) => document.removeEventListener(k, wake, true)); setTimeout(() => { awake = true; tune(); music(); }, 400); };
  ["pointerdown", "keydown"].forEach((k) => document.addEventListener(k, wake, true));
  /* After a page where the tune was playing, most browsers let the next page play right away. If this one does not, the tune
     waits for a tap or a key as usual. */
  if (left) setTimeout(() => { const ctx = !awake && !inside && audio("music"); if (ctx) setTimeout(() => { if (ctx.state === "running") { awake = true; tune(); music(); } }, 200); }, 0);
})();
