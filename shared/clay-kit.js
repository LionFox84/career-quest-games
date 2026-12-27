/* The clay kit: softer, richer shapes and real light for the farm scenes.

   What is here:
   - V.clay.light(st, o) turns on the richer light for one scene: a warm sun with a real soft shadow, cool light from
     the sky, and colors worked out the way light really adds up. st.reset() puts everything back.
   - V.clay.mat(...) and V.clay.water(...) are the two materials that go with it.
   - V.Clay() is a builder like V.Builder, for shapes with their own colors, and with groups that can be placed as one.
   - Shapes: surf (any curved sheet), blob (puffy leaves, bushes, clouds), rock, rbox (a box whose rounded edge stays
     the same size however long the box is), tube.
   - Models: pine, oak, bush, windmill, farmhouse. Any farm scene can use them. */
(function () {
  const V = KIT.vg3d, T = window.THREE;
  if (!V || !T) return;
  const K = V.clay = {};
  const TAU = Math.PI * 2, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), mix = (a, b, k) => a + (b - a) * k;
  const step = (a, b, v) => { const k = clamp((v - a) / (b - a), 0, 1); return k * k * (3 - 2 * k); };
  const cols = {};
  const rgb = (hex) => cols[hex] || (cols[hex] = [1, 3, 5].map((i) => parseInt(hex.substr(i, 2), 16) / 255));
  const blend = (a, b, k) => [mix(a[0], b[0], k), mix(a[1], b[1], k), mix(a[2], b[2], k)];
  const times = (c, k) => [Math.min(1, c[0] * k), Math.min(1, c[1] * k), Math.min(1, c[2] * k)];

  /* Smooth, repeatable noise from 0 to 1 */
  const hash = (x, y) => { let n = Math.imul(x, 374761393) + Math.imul(y, 668265263) | 0; n = Math.imul(n ^ (n >>> 13), 1274126177); return ((n ^ (n >>> 16)) >>> 0) / 4294967296; };
  const noise = (x, y) => { const i = Math.floor(x), j = Math.floor(y), a = x - i, b = y - j, u = a * a * (3 - 2 * a), w = b * b * (3 - 2 * b); return mix(mix(hash(i, j), hash(i + 1, j), u), mix(hash(i, j + 1), hash(i + 1, j + 1), u), w); };
  const fbm = (x, y) => noise(x, y) * 0.53 + noise(x * 2.03 + 7, y * 2.03 + 3) * 0.29 + noise(x * 4.1 + 1, y * 4.1 + 9) * 0.18;
  Object.assign(K, { clamp, mix, step, rgb, blend, times, noise, fbm, hash });

  /* ---------- Light and materials ---------- */
  /* A small picture of tileable noise, made once per scene. Red is broad, green is finer, blue is finest. */
  function noiseTex(st) {
    const N = 128, d = new Uint8Array(N * N * 4), wrap = (x, y, f, o) => { const i = Math.floor(x * f), j = Math.floor(y * f), a = x * f - i, b = y * f - j, u = a * a * (3 - 2 * a), w = b * b * (3 - 2 * b), h = (p, q) => hash((p % f) + o, (q % f) + o * 3); return mix(mix(h(i, j), h(i + 1, j), u), mix(h(i, j + 1), h(i + 1, j + 1), u), w); };
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const u = x / N, w = y / N, k = (y * N + x) * 4;
      d[k] = 255 * (wrap(u, w, 6, 11) * 0.62 + wrap(u, w, 13, 23) * 0.38); d[k + 1] = 255 * (wrap(u, w, 17, 31) * 0.6 + wrap(u, w, 34, 47) * 0.4); d[k + 2] = 255 * wrap(u, w, 52, 53); d[k + 3] = 255;
    }
    const t = st.keep(new T.DataTexture(d, N, N, T.RGBAFormat));
    t.wrapS = t.wrapT = T.RepeatWrapping; t.magFilter = T.LinearFilter; t.minFilter = T.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true;
    return t;
  }
  K.light = function (st, o) {
    o = o || {};
    const R = st.renderer, sun = st.sun, hemi = st.scene.children.find((c) => c.isHemisphereLight), box = o.box || [-13, 13, -9, 9];
    const was = { enc: R.outputEncoding, sun: [sun.color.clone(), sun.intensity, sun.position.clone()], hemi: [hemi.color.clone(), hemi.groundColor.clone(), hemi.intensity] };
    R.outputEncoding = T.sRGBEncoding;
    R.shadowMap.enabled = true; R.shadowMap.type = T.PCFShadowMap; R.shadowMap.autoUpdate = false; R.shadowMap.needsUpdate = true;
    const lin = (c, h) => c.set(h).convertSRGBToLinear();
    lin(sun.color, o.sunColor || "#FFE3B8"); sun.intensity = o.sun || 1.22;
    lin(hemi.color, o.sky || "#BBD9FF"); lin(hemi.groundColor, o.ground || "#C9A77A"); hemi.intensity = o.fill || 0.56;
    sun.position.set(...(o.from || [-10, 11.5, 5.5]));
    sun.target.position.set(...(o.at || [0.6, 0, -1.6])); st.scene.add(sun.target); sun.position.add(sun.target.position);
    sun.castShadow = true;
    const sh = sun.shadow, cam = sh.camera;
    [cam.left, cam.right, cam.bottom, cam.top] = box; cam.near = 1; cam.far = 40; cam.updateProjectionMatrix();
    sh.mapSize.set(o.map || 2048, o.map || 2048); sh.radius = o.soft || 2.4; sh.bias = -0.0006; sh.normalBias = 0.035;
    st.clayNoise = noiseTex(st);
    st.undo = () => {
      R.outputEncoding = was.enc; R.shadowMap.enabled = false; sun.castShadow = false;
      if (sh.map) { sh.map.dispose(); sh.map = null; }
      sun.color.copy(was.sun[0]); sun.intensity = was.sun[1]; sun.position.copy(was.sun[2]); sun.target.position.set(0, 0, 0); st.scene.remove(sun.target);
      hemi.color.copy(was.hemi[0]); hemi.groundColor.copy(was.hemi[1]); hemi.intensity = was.hemi[2];
      st.clayNoise = null;
    };
    st.shadeNow = () => { R.shadowMap.needsUpdate = true; };
  };
  const WORLD_V = "\nvec4 ckW = vec4( transformed, 1.0 );\n#ifdef USE_INSTANCING\n\tckW = instanceMatrix * ckW;\n#endif\nckW = modelMatrix * ckW; vCk = ckW.xyz;\n";
  /* Soft light that wraps a little past the edge, and a faint glow along the outline, like clay under a lamp */
  /* A soft shadow edge from 8 looks at the shadow picture, or 4 where they agree, which is nearly everywhere. The library's own takes 17, which costs a small laptop too much. */
  const SOFT = `float getShadow( sampler2D shadowMap, vec2 mapSize, float bias, float radius, vec4 sc ) {
    sc.xyz /= sc.w; sc.z += bias;
    if ( sc.x < 0. || sc.x > 1. || sc.y < 0. || sc.y > 1. || sc.z > 1. ) return 1.;
    vec2 r = radius / mapSize;
    float far = texture2DCompare( shadowMap, sc.xy + r * vec2( .92, .31 ), sc.z ) + texture2DCompare( shadowMap, sc.xy + r * vec2( -.36, .95 ), sc.z ) + texture2DCompare( shadowMap, sc.xy + r * vec2( -.97, -.24 ), sc.z ) + texture2DCompare( shadowMap, sc.xy + r * vec2( .3, -.98 ), sc.z );
    if ( far < .5 || far > 3.5 ) return far * .25;
    return ( far + texture2DCompare( shadowMap, sc.xy + r * vec2( .32, .14 ), sc.z ) + texture2DCompare( shadowMap, sc.xy + r * vec2( -.18, .37 ), sc.z ) + texture2DCompare( shadowMap, sc.xy + r * vec2( -.35, -.21 ), sc.z ) + texture2DCompare( shadowMap, sc.xy + r * vec2( .15, -.42 ), sc.z ) ) * .125;
  }
  `;
  const PARS = (() => { const c = T.ShaderChunk.shadowmap_pars_fragment, a = c.indexOf("float getShadow("), b = c.indexOf("vec2 cubeToUV"); return a > 0 && b > a ? c.slice(0, a) + SOFT + c.slice(b) : c; })();
  const soften = (sd, wrap, rim) => {
    sd.fragmentShader = sd.fragmentShader
      .replace("#include <shadowmap_pars_fragment>", PARS)
      .replace("#include <lights_lambert_pars_fragment>", T.ShaderChunk.lights_lambert_pars_fragment.replace("saturate( dot( geometry.normal, directLight.direction ) )", "saturate( ( dot( geometry.normal, directLight.direction ) + " + wrap + " ) / ( 1.0 + " + wrap + " ) )"))
      .replace("#include <output_fragment>", "float ckRim = 1.0 - saturate( dot( normal, normalize( vViewPosition ) ) ); ckRim *= ckRim * ckRim;\noutgoingLight += diffuseColor.rgb * ckRim * " + rim + ";\n#include <output_fragment>");
  };
  /* The clay material. o.sway lets the wind move it. o.vert and o.frag add to the shader: frag may change diffuseColor. */
  K.mat = function (st, o) {
    o = o || {};
    const m = st.keep(new T.MeshLambertMaterial({ vertexColors: !o.plain, side: o.side || T.FrontSide, map: o.map || null }));
    const amp = { value: st.calm ? 0 : o.sway || 0 };
    m.onBeforeCompile = (sd) => {
      sd.uniforms.ckNoise = { value: st.clayNoise }; sd.uniforms.ckTime = st.wind; sd.uniforms.ckAmp = amp;
      Object.assign(sd.uniforms, o.uniforms || {});
      sd.vertexShader = "varying vec3 vCk;\nuniform float ckTime;\nuniform float ckAmp;\n" + (o.vertPars || "") + sd.vertexShader
        .replace("#include <project_vertex>", WORLD_V + (o.sway ? "float ckH = max( transformed.y, 0.0 ) * ckAmp;\nckW.x += ( sin( ckTime * 1.6 + ckW.x * 0.8 + ckW.z * 0.6 ) + sin( ckTime * 0.7 + ckW.z * 0.4 ) * 0.6 ) * ckH;\nckW.z += cos( ckTime * 1.2 + ckW.x * 0.6 ) * ckH * 0.5;\n" : "") + (o.vert || "") + "vec4 mvPosition = viewMatrix * ckW;\ngl_Position = projectionMatrix * mvPosition;");
      sd.fragmentShader = "varying vec3 vCk;\nuniform sampler2D ckNoise;\nuniform float ckTime;\n" + (o.fragPars || "") + sd.fragmentShader
        .replace("#include <color_fragment>", "#include <color_fragment>\n" + (o.frag || "diffuseColor.rgb *= 0.94 + 0.12 * texture2D( ckNoise, vCk.xz * 0.35 + vCk.y * 0.21 ).g;\n") + "diffuseColor.rgb = max( diffuseColor.rgb, 0.0 ); diffuseColor.rgb *= diffuseColor.rgb * ( 0.76 + 0.24 * diffuseColor.rgb );\n");
      soften(sd, o.wrap || "0.18", o.rim || "0.35");
    };
    m.customProgramCacheKey = () => "clay" + (o.key || "") + (o.sway ? "s" : "");
    return m;
  };

  /* The ground of a place where nothing big moves. Flat ground is lit the same everywhere, so its light is worked out once
     here, and its shadows are painted into one picture by K.shade(). That is much less work for a small laptop than K.mat,
     because the ground covers most of the screen. Takes map, frag, wrap, and key like K.mat, and looks the same. */
  K.ground = function (st, o) {
    const m = st.keep(new T.MeshBasicMaterial({ map: o.map || null })), sun = st.sun, hemi = st.scene.children.find((c) => c.isHemisphereLight), wrap = +(o.wrap || 0.18);
    const up = sun.position.clone().sub(sun.target.position).normalize().y, lin = (c, k) => new T.Vector3(c.r, c.g, c.b).multiplyScalar(k);
    st.shade = st.shade || { map: { value: null }, area: { value: new T.Vector4(0, 0, 0, 0) } };
    m.onBeforeCompile = (sd) => {
      Object.assign(sd.uniforms, { ckNoise: { value: st.clayNoise }, ckShade: st.shade.map, ckArea: st.shade.area, ckSky: { value: lin(hemi.color, hemi.intensity) }, ckSun: { value: lin(sun.color, sun.intensity * (up + wrap) / (1 + wrap)) } });
      sd.vertexShader = "varying vec3 vCk;\n" + sd.vertexShader.replace("#include <project_vertex>", WORLD_V + "vec4 mvPosition = viewMatrix * ckW;\ngl_Position = projectionMatrix * mvPosition;");
      sd.fragmentShader = "varying vec3 vCk;\nuniform sampler2D ckNoise, ckShade;\nuniform vec4 ckArea;\nuniform vec3 ckSky, ckSun;\n" + sd.fragmentShader
        .replace("#include <color_fragment>", "#include <color_fragment>\n" + (o.frag || "") + "diffuseColor.rgb = max( diffuseColor.rgb, 0.0 ); diffuseColor.rgb *= diffuseColor.rgb * ( 0.76 + 0.24 * diffuseColor.rgb );\n")
        .replace("#include <output_fragment>", "vec2 ckQ = ( vCk.xz - ckArea.xy ) * ckArea.zw;\nfloat ckDark = ckArea.z > 0.0 && ckQ.x > 0.0 && ckQ.x < 1.0 && ckQ.y > 0.0 && ckQ.y < 1.0 ? texture2D( ckShade, ckQ ).a : 0.0;\noutgoingLight = diffuseColor.rgb * ( ckSky + ckSun * ( 1.0 - ckDark ) );\n#include <output_fragment>");
    };
    m.customProgramCacheKey = () => "clayground" + (o.key || "");
    return m;
  };
  /* Paint the shadows that fall on the ground into one picture for K.ground. Call it once, after the first picture has been drawn.
     box is [left, right, back, front]. */
  K.shade = function (st, box) {
    if (!st.shade) return;
    const [x0, x1, z0, z1] = box, w = x1 - x0, d = z1 - z0, big = 2048 / Math.max(w, d), R = st.renderer, LAY = 7, hold = R.getRenderTarget(), clear = R.getClearColor(new T.Color()), alpha = R.getClearAlpha(), back = st.scene.background;
    const to = st.keep(new T.WebGLRenderTarget(Math.round(w * big), Math.round(d * big), { depthBuffer: false })), cam = new T.OrthographicCamera(-w / 2, w / 2, d / 2, -d / 2, 0.1, 10);
    const mat = new T.ShadowMaterial({ opacity: 1 }), geo = new T.PlaneGeometry(w, d).rotateX(-Math.PI / 2), m = new T.Mesh(geo, mat), lamps = st.scene.children.filter((c) => c.isLight);
    mat.onBeforeCompile = (sd) => { sd.fragmentShader = sd.fragmentShader.replace("#include <shadowmap_pars_fragment>", PARS); };
    m.position.set((x0 + x1) / 2, 0, (z0 + z1) / 2); m.receiveShadow = true; m.layers.set(LAY); st.scene.add(m);
    cam.position.set(m.position.x, 5, m.position.z); cam.up.set(0, 0, -1); cam.lookAt(m.position); cam.layers.set(LAY); lamps.forEach((l) => l.layers.enable(LAY));
    st.scene.background = null; R.setClearColor(0x000000, 0); R.setRenderTarget(to); R.clear(); R.render(st.scene, cam); R.setRenderTarget(hold);
    R.setClearColor(clear, alpha); st.scene.background = back; st.scene.remove(m); lamps.forEach((l) => l.layers.disable(LAY)); geo.dispose(); mat.dispose();
    /* The picture is stored upside down, so front and back trade places */
    st.shade.map.value = to.texture; st.shade.area.value.set(x0, z1, 1 / w, -1 / d);
  };

  /* Water. The shape needs three extra numbers at each point: flow (how far along, how far across from -1 to 1) and
     deep (how deep the bed is there). kind: "stream" runs along the flow, "lake" drifts, "fall" rushes with foam.
     u.grow is how far the water has come (0 to 1), u.level is how full the lake is. */
  K.water = function (st, kind, total) {
    const u = { grow: { value: 0 }, total: { value: total || 1 }, level: { value: 0 } };
    const frag = `
      vec2 f = vFlow; float t = ckTime; float d = vDeep;
      vec3 shallow = vec3( .30, .78, .82 ), deep = vec3( .03, .37, .64 ), foamC = vec3( .97, 1., 1. );
      float foam = 0.0, n1, n2; vec2 tilt;
      ` + (kind === "lake" ? `
      d = ckLevel - vDeep; if ( d < 0.0 || f.y < 0.0 ) discard;
      n1 = texture2D( ckNoise, vCk.xz * .16 + vec2( t * .012, t * .008 ) ).g; n2 = texture2D( ckNoise, vCk.xz * .23 - vec2( t * .015, -t * .006 ) ).g;
      vec3 c = mix( shallow, deep, smoothstep( .02, .62, d + ( n1 - .5 ) * .12 ) );
      c *= .92 + .2 * smoothstep( .36, .64, n1 * .5 + n2 * .5 );
      float ring = sin( d * 58.0 - t * 1.3 + n1 * 5.0 );
      foam = smoothstep( .055, .02, d + ( n2 - .5 ) * .05 ) + smoothstep( .55, .9, ring ) * smoothstep( .22, .04, d ) * .45;
      float glint = smoothstep( .035, .0, abs( n1 - n2 ) ) * smoothstep( .52, .68, texture2D( ckNoise, vCk.xz * .09 + t * .004 ).r );
      foam += glint * .5 * smoothstep( .1, .3, d );
      tilt = vec2( n1 - .5, n2 - .5 ); diffuseColor.a = f.x;
      ` : `
      float head = ckGrow * ckTotal * 1.06 - f.x; if ( head < 0.0 ) discard;
      float sp = ` + (kind === "fall" ? "1.5" : ".62") + ` + vSteep * 1.1;
      n1 = texture2D( ckNoise, vec2( f.y * .16, f.x * ` + (kind === "fall" ? ".10" : ".17") + ` - t * sp * .17 ) ).g;
      n2 = texture2D( ckNoise, vec2( f.y * .21 + .4, f.x * ` + (kind === "fall" ? ".07" : ".12") + ` - t * sp * .21 ) ).r;
      vec3 c = mix( shallow, deep, smoothstep( .15, 1., ( 1. - f.y * f.y ) * d + ( n2 - .5 ) * .5 ) );
      float rush = clamp( vSteep, 0., 1. );
      foam = smoothstep( .60 - rush * .22, .72 - rush * .1, n1 * .6 + n2 * .46 ) * ( .45 + rush * .5 );
      foam += smoothstep( .74, .97, abs( f.y ) + ( n1 - .5 ) * .5 ) * .7;
      foam += smoothstep( .22, .0, head ) * .9 * step( ckGrow, .99 );
      if ( f.x < ( n1 - .3 ) * .5 * ckSoft ) discard;
      tilt = vec2( n1 - .5, n2 - .5 );
      `) + `
      diffuseColor.rgb = mix( c, foamC, clamp( foam, 0., 1. ) );
      vec3 ckN = normalize( vec3( tilt.x * .9, 1., tilt.y * .9 ) ), ckV = normalize( cameraPosition - vCk );
      float ckF = pow( 1. - max( dot( ckN, ckV ), 0. ), 2.6 );
      diffuseColor.rgb = mix( diffuseColor.rgb, vec3( .80, .93, 1. ), ckF * .5 );
      ckSpark = pow( max( dot( ckN, normalize( ckV + normalize( vec3( -10., 11.5, 5.5 ) ) ) ), 0. ), 260. ) * smoothstep( .5, .75, texture2D( ckNoise, vCk.xz * 1.1 + t * .05 ).b );
    `;
    const m = K.mat(st, { plain: true, key: "water" + kind, frag, uniforms: { ckGrow: u.grow, ckTotal: u.total, ckLevel: u.level, ckSoft: { value: kind === "fall" ? 1 : 0 } }, side: T.DoubleSide, rim: "0.0", wrap: "0.4",
      vertPars: "attribute vec2 flow;\nattribute float deep;\nattribute float steep;\nvarying vec2 vFlow;\nvarying float vDeep;\nvarying float vSteep;\n", vert: "vFlow = flow; vDeep = deep; vSteep = steep;\n",
      fragPars: "varying vec2 vFlow;\nvarying float vDeep;\nvarying float vSteep;\nuniform float ckGrow;\nuniform float ckTotal;\nuniform float ckLevel;\nuniform float ckSoft;\nfloat ckSpark = 0.0;\n" });
    const was = m.onBeforeCompile;
    m.onBeforeCompile = (sd) => { was(sd); sd.fragmentShader = sd.fragmentShader.replace("#include <output_fragment>", "outgoingLight += vec3( 1., .96, .85 ) * ckSpark * 1.6;\n#include <output_fragment>"); };
    if (kind === "lake") { m.transparent = true; }
    m.u = u;
    return m;
  };

  /* ---------- Shapes. Each is a plain geometry with position, normal, index, and sometimes its own colors. ---------- */
  /* A sheet of nu by nv squares. at(u, v) gives a point for u and v from 0 to 1. ring joins the last column to the first.
     tint(u, v, point) may give each point a color. */
  K.surf = function (nu, nv, at, ring, tint, extra) {
    const w = ring ? nu : nu + 1, P = [], C = tint ? [] : null, I = [];
    for (let j = 0; j <= nv; j++) for (let i = 0; i < w; i++) { const p = at(i / nu, j / nv); P.push(p[0], p[1], p[2]); if (C) { const c = tint(i / nu, j / nv, p); C.push(c[0], c[1], c[2]); } }
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * w + i, b = j * w + (i + 1) % w, c = a + w, d = b + w; I.push(a, c, b, b, c, d); }
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(P, 3)); if (C) g.setAttribute("color", new T.Float32BufferAttribute(C, 3));
    g.setIndex(I); g.computeVertexNormals();
    /* Where a whole row meets at one point (the top of a cone), share one normal so it looks round */
    const N = g.attributes.normal;
    for (let j = 0; j <= nv; j += nv) {
      let same = true; const o = j * w * 3;
      for (let i = 1; i < w && same; i++) same = Math.abs(P[o + i * 3] - P[o]) + Math.abs(P[o + i * 3 + 1] - P[o + 1]) + Math.abs(P[o + i * 3 + 2] - P[o + 2]) < 1e-6;
      if (!same) continue;
      let x = 0, y = 0, z = 0; for (let i = 0; i < w; i++) { x += N.getX(j * w + i); y += N.getY(j * w + i); z += N.getZ(j * w + i); }
      const l = Math.hypot(x, y, z) || 1; for (let i = 0; i < w; i++) N.setXYZ(j * w + i, x / l, y / l, z / l);
    }
    return g;
  };
  /* Several balls pressed into one puffy shape with soft creases. lobes: [[x, y, z, radius], ...] around the middle.
     Colors go from dark in the creases and underneath to light on top. */
  K.blob = function (lobes, dark, lite, nu, nv, flat) {
    dark = rgb(dark); lite = rgb(lite);
    const reach = (dx, dy, dz) => { let s = 0; for (const [x, y, z, r] of lobes) { const b = dx * x + dy * y + dz * z, c = x * x + y * y + z * z - r * r, q = b * b - c; if (q > 0) { const k = b + Math.sqrt(q); if (k > 0) s += Math.pow(k, 14); } } return Math.pow(s, 1 / 14); };
    let hi = -9, lo = 9, far = 0; lobes.forEach(([x, y, z, r]) => { hi = Math.max(hi, y + r); lo = Math.min(lo, y - r); far = Math.max(far, Math.hypot(x, y, z) + r); });
    const dir = (u, v) => { const a = u * TAU, b = v * Math.PI, s = Math.sin(b); return [Math.cos(a) * s, Math.cos(b), -Math.sin(a) * s]; };
    return K.surf(nu || 18, nv || 11, (u, v) => { const d = dir(u, v), k = reach(d[0], d[1], d[2]); return [d[0] * k, Math.max(d[1] * k, flat === undefined ? -99 : flat), d[2] * k]; }, true,
      (u, v, p) => { const k = clamp((p[1] - lo) / (hi - lo), 0, 1), out = Math.hypot(p[0], p[1], p[2]) / far; return blend(dark, lite, clamp(k * 0.75 + step(0.6, 1, out) * 0.4 - 0.05, 0, 1)); });
  };
  /* A chunky boulder: a ball cut by a few flat faces, with the edges worn round */
  K.rock = function (seed, a, b, nu, nv) {
    const r = V.rnd(seed), cut = []; a = rgb(a || "#8B8794"); b = rgb(b || "#CFC6BE");
    for (let i = 0; i < 13; i++) { const y = r() * 1.7 - 0.7, t = r() * TAU, s = Math.sqrt(Math.max(0, 1 - y * y)); cut.push([Math.cos(t) * s, y, Math.sin(t) * s, 0.56 + r() * 0.3]); }
    return K.surf(nu || 14, nv || 9, (u, v) => { const t = u * TAU, p = v * Math.PI, s = Math.sin(p), d = [Math.cos(t) * s, Math.cos(p), -Math.sin(t) * s]; let q = 1; for (const c of cut) { const k = d[0] * c[0] + d[1] * c[1] + d[2] * c[2]; if (k > 0.05) q += Math.pow(c[3] / k, -20); } const k = Math.pow(q, -1 / 20); return [d[0] * k, d[1] * k, d[2] * k]; }, true,
      (u, v, p) => blend(a, b, clamp(0.45 + p[1] * 0.75, 0, 1)));
  };
  /* A box with the same rounded edge all the way round */
  const boxes = {};
  K.rbox = function (w, h, d, r) {
    r = Math.min(r === undefined ? 0.04 : r, w / 2.01, h / 2.01, d / 2.01);
    const key = [w, h, d, r].map((v) => v.toFixed(3)).join();
    if (boxes[key]) return boxes[key];
    /* A thin slat's edge is too small to see round, so it is a plain box */
    if (r < 0.0171 || Math.min(w, h, d) < 0.032) { const q = new T.BoxGeometry(w, h, d); return (boxes[key] = q); }
    const g = new T.BoxGeometry(1, 1, 1, 3, 3, 3), P = g.attributes.position, N = g.attributes.normal, half = [w / 2 - r, h / 2 - r, d / 2 - r], q = [0, 0, 0], n = [0, 0, 0];
    for (let i = 0; i < P.count; i++) {
      [P.getX(i), P.getY(i), P.getZ(i)].forEach((v, a) => { const edge = Math.abs(v) > 0.4; q[a] = Math.sign(v) * half[a]; n[a] = edge ? Math.sign(v) : 0; });
      const l = Math.hypot(n[0], n[1], n[2]) || 1;
      P.setXYZ(i, q[0] + n[0] / l * r, q[1] + n[1] / l * r, q[2] + n[2] / l * r); N.setXYZ(i, n[0] / l, n[1] / l, n[2] / l);
    }
    return (boxes[key] = g);
  };
  /* A round shape turned on a wheel. rows: [[radius, height], ...] from the top down. */
  K.turn = (rows, n, tint) => K.surf(n || 16, rows.length - 1, (u, v) => { const q = rows[Math.round(v * (rows.length - 1))], a = u * TAU; return [Math.cos(a) * q[0], q[1], -Math.sin(a) * q[0]]; }, true, tint);
  /* A round tube through a list of points. r is its radius, or r(v) for one that gets thinner from v = 0 to 1.
     Each ring's sideways direction a follows on from the ring before it. If it were worked out again at each point, it could
     jump to the other side where the tube turns to straight up or down, and the tube would pinch to nothing there. */
  K.tube = function (pts, r, n) {
    const p = pts.map((q) => new T.Vector3(q[0], q[1], q[2])), up = new T.Vector3(0.13, 1, 0.07).normalize(), f = [];
    p.forEach((q, i) => { const d = p[Math.min(p.length - 1, i + 1)].clone().sub(p[Math.max(0, i - 1)]).normalize(), a = i ? f[i - 1][1].clone() : new T.Vector3(); a.addScaledVector(d, -a.dot(d)); if (a.length() < 0.1) a.copy(d).cross(Math.abs(d.y) > 0.95 ? new T.Vector3(1, 0, 0) : up); a.normalize(); f.push([q, a, a.clone().cross(d)]); });
    n = n || 7;
    return K.surf(n, p.length - 1, (u, v) => { const [q, a, b] = f[Math.round(v * (p.length - 1))], t = u * TAU, w = typeof r === "function" ? r(v) : r, c = Math.cos(t) * w, s = Math.sin(t) * w; return [q.x + a.x * c + b.x * s, q.y + a.y * c + b.y * s, q.z + a.z * c + b.z * s]; }, true);
  };

  /* A builder for these shapes. put(geo, color, x, y, z, ry, rx, rz, sx, sy, sz) adds one.
     color is a hex color, or null to use the shape's own. at(x, y, z, ry, size, fill) builds a group and places it whole. */
  V.Clay = function () {
    const parts = [], stack = [new T.Matrix4()], e = new T.Euler(), q = new T.Quaternion();
    const M = (x, y, z, ry, rx, rz, sx, sy, sz) => new T.Matrix4().compose(new T.Vector3(x || 0, y || 0, z || 0), q.setFromEuler(e.set(rx || 0, ry || 0, rz || 0, "YXZ")), new T.Vector3(sx || 1, sy || sx || 1, sz || sx || 1));
    const B = {
      put(g, c, x, y, z, ry, rx, rz, sx, sy, sz) { parts.push([g, c ? (typeof c === "string" ? rgb(c) : c) : null, stack[stack.length - 1].clone().multiply(M(x, y, z, ry, rx, rz, sx, sy, sz))]); return B; },
      box(c, w, h, d, x, y, z, ry, rx, rz, r) { return B.put(K.rbox(w, h, d, r), c, x, y, z, ry, rx, rz); },
      at(x, y, z, ry, size, fill) { stack.push(stack[stack.length - 1].clone().multiply(M(x, y, z, ry, 0, 0, size || 1))); fill(B); stack.pop(); return B; },
      /* The same, placed by a ready-made matrix */
      under(m4, fill) { stack.push(stack[stack.length - 1].clone().multiply(m4)); fill(B); stack.pop(); return B; },
      geo() {
        let nv = 0, ni = 0; parts.forEach(([g]) => { nv += g.attributes.position.count; ni += g.index.count; });
        const P = new Float32Array(nv * 3), N = new Float32Array(nv * 3), C = new Float32Array(nv * 3), I = nv > 65535 ? new Uint32Array(ni) : new Uint16Array(ni), v = new T.Vector3(), nm = new T.Matrix3();
        let a = 0, b = 0;
        parts.forEach(([g, c, m]) => {
          const p = g.attributes.position, n = g.attributes.normal, k = g.attributes.color, ix = g.index; nm.getNormalMatrix(m);
          for (let i = 0; i < p.count; i++) { const o = (a + i) * 3; v.fromBufferAttribute(p, i).applyMatrix4(m).toArray(P, o); v.fromBufferAttribute(n, i).applyMatrix3(nm).normalize().toArray(N, o); if (c) { C[o] = c[0]; C[o + 1] = c[1]; C[o + 2] = c[2]; } else { C[o] = k.getX(i); C[o + 1] = k.getY(i); C[o + 2] = k.getZ(i); } }
          for (let i = 0; i < ix.count; i++) I[b++] = ix.getX(i) + a;
          a += p.count;
        });
        const g = new T.BufferGeometry();
        g.setAttribute("position", new T.BufferAttribute(P, 3)); g.setAttribute("normal", new T.BufferAttribute(N, 3)); g.setAttribute("color", new T.BufferAttribute(C, 3)); g.setIndex(new T.BufferAttribute(I, 1));
        return g;
      }
    };
    return B;
  };
  /* Put a finished shape in the scene. cast and take say if it makes and shows shadows. */
  K.add = function (st, geo, mat, cast, take) { const m = new T.Mesh(st.keep(geo), mat); m.castShadow = cast !== false; m.receiveShadow = take !== false; st.add(m); return m; };
  /* Many copies of one shape. list: [[x, y, z, size, turn, tint 0 to 1], ...] */
  K.many = function (st, geo, mat, list, tints, cast) {
    const im = new T.InstancedMesh(st.keep(geo), mat, Math.max(1, list.length)), m = new T.Matrix4(), q = new T.Quaternion(), up = new T.Vector3(0, 1, 0), a = new T.Vector3(), s = new T.Vector3(), c = new T.Color();
    list.forEach(([x, y, z, k, turn, tint, tall], i) => { im.setMatrixAt(i, m.compose(a.set(x, y, z), q.setFromAxisAngle(up, turn || 0), s.set(k, k * (tall || 1), k))); if (tints) { const h = blend(rgb(tints[0]), rgb(tints[1]), tint || 0); im.setColorAt(i, c.setRGB(h[0], h[1], h[2])); } });
    im.count = list.length; im.frustumCulled = false; im.castShadow = cast !== false; im.receiveShadow = true; st.add(im);
    return im;
  };

  /* Like K.many, but in squares "size" across, so only the copies in view are drawn. Use it for a place wider than the screen. */
  K.spread = function (st, geo, mat, list, tints, cast, size) {
    const cells = {}, v = new T.Vector3();
    if (!geo.boundingSphere) geo.computeBoundingSphere();
    const reach = geo.boundingSphere.center.length() + geo.boundingSphere.radius;
    list.forEach((q) => { const k = Math.floor(q[0] / size) + "," + Math.floor(q[2] / size); (cells[k] = cells[k] || []).push(q); });
    return Object.keys(cells).map((k) => {
      const l = cells[k], g = new T.BufferGeometry(), ball = g.boundingSphere = new T.Sphere();
      Object.keys(geo.attributes).forEach((n) => g.setAttribute(n, geo.attributes[n])); g.setIndex(geo.index);
      l.forEach((q) => ball.center.add(v.set(q[0], q[1], q[2]).divideScalar(l.length)));
      l.forEach((q) => { ball.radius = Math.max(ball.radius, ball.center.distanceTo(v.set(q[0], q[1], q[2])) + reach * q[3] * Math.max(1, q[6] || 1)); });
      const im = K.many(st, g, mat, l, tints, cast); im.frustumCulled = true;
      return im;
    });
  };
  /* Cut one big shape into squares "size" across, each its own shape, for the same reason. A triangle goes to the square its middle is in. */
  K.cells = function (geo, size) {
    const P = geo.attributes.position, ix = geo.index, cells = {};
    for (let i = 0; i < ix.count; i += 3) {
      const a = ix.getX(i), b = ix.getX(i + 1), c = ix.getX(i + 2), k = Math.floor((P.getX(a) + P.getX(b) + P.getX(c)) / 3 / size) + "," + Math.floor((P.getZ(a) + P.getZ(b) + P.getZ(c)) / 3 / size);
      (cells[k] = cells[k] || []).push(a, b, c);
    }
    return Object.keys(cells).map((k) => {
      const at = new Map(), old = [], I = cells[k].map((i) => { if (!at.has(i)) { at.set(i, old.length); old.push(i); } return at.get(i); }), g = new T.BufferGeometry();
      ["position", "normal", "color"].forEach((n) => { const s = geo.attributes[n].array, d = new Float32Array(old.length * 3); old.forEach((o, j) => { d[j * 3] = s[o * 3]; d[j * 3 + 1] = s[o * 3 + 1]; d[j * 3 + 2] = s[o * 3 + 2]; }); g.setAttribute(n, new T.BufferAttribute(d, 3)); });
      g.setIndex(new T.BufferAttribute(old.length > 65535 ? new Uint32Array(I) : new Uint16Array(I), 1)); g.computeBoundingSphere();
      return g;
    });
  };

  /* ---------- Models ---------- */
  /* A pine about 1 tall: skirts of drooping, scalloped branches, lightest at the tips */
  K.pine = function (o) {
    o = o || {};
    const b = V.Clay(), n = o.tiers || 4, seg = o.seg || 12, dark = rgb(o.dark || "#1F5A3C"), lite = rgb(o.lite || "#63A85A"), tip = rgb(o.tip || "#8CC56A");
    b.put(K.turn([[0.045, 0.3], [0.055, 0.1], [0.085, -0.06]], 7), "#7A4F34");
    for (let k = 0; k < n; k++) {
      const f = k / (n - 1), R = mix(0.31, 0.135, f), y0 = mix(0.15, 0.66, f), top = mix(0.52, 1.0, f), lob = 7 - Math.round(f * 2), ph = k * 1.7;
      /* down the outside, round the lip, and back under */
      const prof = [[0, 1], [0.2, 0.8], [0.55, 0.42], [0.88, 0.1], [1, 0], [0.5, 0.04]];
      b.put(K.surf(seg, 5, (u, v) => { const j = Math.round(v * 5), a = u * TAU, w = Math.cos(a * lob + ph), out = prof[j][0], r = R * out * (1 + 0.13 * w * out), y = y0 + (top - y0) * prof[j][1] - (j > 1 && j < 5 ? 0.028 * w * out : 0); return [Math.cos(a) * r, y, -Math.sin(a) * r]; }, true,
        (u, v) => { const j = Math.round(v * 5), w = Math.cos(u * TAU * lob + ph) * 0.5 + 0.5; return j > 4 ? times(dark, 0.7) : blend(dark, j === 4 ? tip : lite, clamp([0.75 - (1 - f) * 0.75, 0.35, 0.5, 0.75, 0.95][j] * (0.6 + 0.4 * w), 0, 1)); }));
    }
    return b;
  };
  /* A round valley oak about 1 tall */
  K.oak = function (seed, dark, lite) {
    const r = V.rnd(seed), b = V.Clay(), l = [[0, 0.02, 0, 0.27]];
    for (let i = 0; i < 7; i++) { const a = i / 7 * TAU + r() * 0.5; l.push([Math.cos(a) * 0.23, -0.04 + r() * 0.12, Math.sin(a) * 0.23, 0.15 + r() * 0.05]); }
    for (let i = 0; i < 4; i++) { const a = i / 4 * TAU + r(); l.push([Math.cos(a) * 0.13, 0.17 + r() * 0.05, Math.sin(a) * 0.13, 0.15 + r() * 0.04]); }
    b.put(K.turn([[0.05, 0.5], [0.05, 0.25], [0.07, 0.08], [0.12, -0.05]], 7), "#80573A");
    b.put(K.blob(l, dark || "#2F6B3A", lite || "#8DC258", 26, 15), null, 0, 0.62, 0);
    return b;
  };
  K.bush = function (seed, dark, lite) {
    const r = V.rnd(seed), l = [[0, 0.1, 0, 0.3]];
    for (let i = 0; i < 5; i++) { const a = i / 5 * TAU + r() * 0.7; l.push([Math.cos(a) * 0.24, 0.06 + r() * 0.1, Math.sin(a) * 0.24, 0.17 + r() * 0.08]); }
    return V.Clay().put(K.blob(l, dark || "#3A7A3C", lite || "#92C85C", 16, 9, -0.12), null, 0, 0.06, 0);
  };

  /* A roof slope covered in rows of rounded shingles. It starts at the ridge (y = 0, z = 0) and runs down toward +z. */
  const tile = (() => { let g; return () => g || (g = K.surf(6, 3, (u, v) => { const x = u - 0.5, round = Math.sqrt(Math.max(0, 1 - 4 * x * x)), z = v < 0.4 ? 0 : v < 0.7 ? 0.72 + 0.24 * round : 0.76 + 0.24 * round; return [x * 0.96, v < 0.7 ? 0.5 + (v > 0.3 ? 0.35 : 0) - 0.9 * x * x : -0.5, z]; })); })();
  K.shingles = function (b, w, len, slope, rows, per, colors, seed, x0, y0, z0) {
    const r = V.rnd(seed || 3), dz = len / rows, c = Math.cos(slope), s = Math.sin(slope);
    for (let j = 0; j < rows; j++) {
      const n = per + (j % 2), tw = w / per;
      for (let i = 0; i < n; i++) {
        const half = (j % 2) && (i === 0 || i === n - 1), x = (j % 2 ? (i === 0 ? 0.25 : i === n - 1 ? per - 0.25 : i) : i + 0.5) * tw - w / 2, z = j * dz;
        b.put(tile(), times(rgb(colors[Math.floor(r() * colors.length)]), 0.92 + r() * 0.16), x0 + x, y0 - z * s + 0.02 * c, z0 + z * c, 0, slope - 0.09, 0, tw * (half ? 0.5 : 1), 0.055, dz * 1.45);
      }
    }
  };
  /* A cone roof with the same scalloped rows */
  K.cone = function (b, R, H, rows, n, a, c, x, y, z) {
    a = rgb(a); c = rgb(c);
    for (let k = 0; k < rows; k++) {
      const f0 = k / rows, f1 = Math.min(1, (k + 1.35) / rows), prof = [[R * f0, H * (1 - f0) + 0.02], [R * f1, H * (1 - f1) + 0.045], [R * f1 * 1.015, H * (1 - f1) + 0.01], [R * f1 * 0.9, H * (1 - f1) - 0.005]], m = Math.max(5, Math.round(n * (0.45 + 0.55 * f1)));
      b.put(K.surf(m * 4, 3, (u, v) => { const j = Math.round(v * 3), t = u * TAU + (k % 2) * Math.PI / m, sc = j ? Math.abs(Math.sin(u * m * Math.PI)) : 0, k2 = 1 - (j ? 0.07 * (1 - sc) : 0); return [Math.cos(t) * prof[j][0] * k2, prof[j][1] + (j ? 0.05 * (1 - sc) * H / rows * 3 : 0), -Math.sin(t) * prof[j][0] * k2]; }, true,
        (u, v) => { const j = Math.round(v * 3), i = Math.floor(u * m), q = 0.88 + 0.24 * hash(i, k * 7 + rows); return times(blend(a, c, j === 1 ? 0.9 : j === 0 ? 0.1 : 0.35), q); }), null, x, y, z);
    }
  };
  const window2 = (b, w, h, x, y, z, ry, frame, box) => b.at(x, y, z, ry, 1, () => {
    b.box("#5B7F95", w, h, 0.03, 0, 0, 0.005, 0, 0, 0, 0.01).box("#A9DCEB", w * 0.4, h * 0.36, 0.02, -w * 0.24, h * 0.2, 0.02, 0, 0, 0, 0.008);
    [[0, h / 2, w + 0.08, 0.05], [0, -h / 2, w + 0.1, 0.05]].forEach(([a, c, q, t]) => b.box(frame, q, t, 0.07, a, c, 0.02, 0, 0, 0, 0.015));
    [-1, 0, 1].forEach((sd) => b.box(frame, sd ? 0.045 : 0.025, h, sd ? 0.06 : 0.045, sd * w / 2, 0, 0.02, 0, 0, 0, 0.012));
    b.box(frame, w, 0.025, 0.045, 0, 0, 0.02, 0, 0, 0, 0.01);
    if (box) { b.box("#9A6540", w + 0.1, 0.09, 0.11, 0, -h / 2 - 0.07, 0.07, 0, 0, 0, 0.02); for (let i = 0; i < 4; i++) b.put(bit(), ["#F2647A", "#FBE6A2", "#F58FA6", "#FFF6E8"][i], (i - 1.5) * w * 0.28, -h / 2 + 0.005, 0.085, 0, 0, 0, 0.045).put(bit(), "#5D9C48", (i - 1.2) * w * 0.28, -h / 2 - 0.02, 0.1, 0, 0, 0, 0.045); }
  });
  let bitG; const bit = () => bitG || (bitG = K.surf(8, 5, (u, v) => { const a = u * TAU, p = v * Math.PI; return [Math.cos(a) * Math.sin(p), Math.cos(p), -Math.sin(a) * Math.sin(p)]; }, true));
  K.bit = bit;

  /* The farmhouse: board walls on a stone base, a shingle roof, a stone chimney, and a porch. The front faces +z.
     It is about 2 wide and 1.75 tall. Returns nothing; K.house.chimney is where the smoke comes out. */
  K.house = function (b) {
    const W = 1.9, D = 1.25, H = 0.92, base = 0.16, rise = 0.62, WALL = ["#FFF1D8", "#FAE8CB"], TRIM = "#FFFDF5", ROOF = ["#D2503F", "#C4453A", "#DD6048", "#B93E38"], r = V.rnd(5);
    /* stone base */
    for (let i = 0; i < 26; i++) { const p = i / 26 * (W + D) * 2, side = p < W ? 0 : p < W + D ? 1 : p < 2 * W + D ? 2 : 3, q = [p - W / 2, p - W - D / 2, p - W - D - W / 2, p - 2 * W - D - D / 2][side], k = 0.92 + r() * 0.16; b.put(K.rbox(0.25, 0.2, 0.12, 0.05), times(rgb(["#B7AB9F", "#A59A92", "#C6BAAA"][i % 3]), k), [q, W / 2, -q, -W / 2][side], base / 2, [D / 2, -q, -D / 2, q][side], [0, Math.PI / 2, 0, Math.PI / 2][side]); }
    /* board walls: long boards, each leaning out a little at the bottom */
    const n = 8, bh = (H - base) / n;
    for (let i = 0; i < n; i++) b.box(WALL[i % 2], W - 0.04, bh * 1.1, D - 0.04, 0, base + (i + 0.5) * bh, 0, 0, 0, 0, 0.018);
    /* gable ends */
    for (let i = 0; i < 6; i++) { const y = H + (i + 0.5) * rise / 6, d = (D - 0.06) * (1 - (i + 0.55) / 6); b.box(WALL[i % 2], W - 0.06, rise / 6 * 1.1, Math.max(0.06, d), 0, y, 0, 0, 0, 0, 0.015); }
    [-1, 1].forEach((sx) => [-1, 1].forEach((sz) => b.box(TRIM, 0.09, H - base + 0.03, 0.09, sx * (W / 2 - 0.02), (H + base) / 2, sz * (D / 2 - 0.02), 0, 0, 0, 0.02)));
    /* roof */
    const over = 0.2, slope = Math.atan2(rise, D / 2), len = Math.hypot(rise, D / 2) + over, rw = W + 0.34, ry = H + rise + 0.05;
    [1, -1].forEach((sd) => b.at(0, ry, 0, sd > 0 ? 0 : Math.PI, 1, () => {
      b.box("#8E3630", rw - 0.04, 0.05, len, 0, -Math.sin(slope) * len / 2 - 0.01, Math.cos(slope) * len / 2, 0, slope, 0, 0.02);
      K.shingles(b, rw, len, slope, 7, 11, ROOF, sd + 5, 0, 0.02, 0);
      [-1, 1].forEach((sx) => b.box(TRIM, 0.07, 0.11, len + 0.02, sx * (rw / 2), -Math.sin(slope) * len / 2 + 0.0, Math.cos(slope) * len / 2, 0, slope, 0, 0.025));
    }));
    for (let i = 0; i < 10; i++) b.put(K.rbox(rw / 10 * 1.12, 0.1, 0.16, 0.045), ROOF[i % 4], (i - 4.5) * rw / 10, ry + 0.035, 0);
    /* chimney of rounded stones */
    const cx = -0.55, cz = -0.3; K.house.chimney = [cx, 1.98, cz];
    for (let j = 0; j < 7; j++) for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + (j % 2) * 0.35 - 0.17; b.put(K.rbox(0.19, 0.12, 0.13, 0.045), times(rgb(["#B4A79C", "#9C9189", "#C8BBAB"][(i + j) % 3]), 0.95 + r() * 0.1), cx + Math.cos(a) * 0.085, 1.16 + j * 0.105, cz + Math.sin(a) * 0.085, -a + Math.PI / 2); }
    b.box("#D8CCBC", 0.38, 0.08, 0.38, cx, 1.9, cz, 0, 0, 0, 0.03).box("#5A4A44", 0.2, 0.03, 0.2, cx, 1.945, cz, 0, 0, 0, 0.01);
    /* porch: floor, steps, posts, rail, and a small roof of its own */
    const pz = D / 2 + 0.24, pw = 1.12, px = 0.24;
    for (let i = 0; i < 7; i++) b.box(i % 2 ? "#C08A5A" : "#B57F50", pw / 7, 0.07, 0.5, px + (i - 3) * pw / 7, 0.19, pz, 0, 0, 0, 0.015);
    b.box("#A79B90", pw - 0.06, 0.16, 0.42, px, 0.08, pz, 0, 0, 0, 0.03).box("#C7BBAD", 0.44, 0.1, 0.16, px, 0.05, pz + 0.32, 0, 0, 0, 0.03);
    [-1, -0.36, 0.36, 1].forEach((k) => b.box(TRIM, 0.07, 0.62, 0.07, px + k * (pw / 2 - 0.05), 0.52, pz + 0.2, 0, 0, 0, 0.02));
    [-1, 1].forEach((k) => { b.box(TRIM, pw * 0.3, 0.045, 0.045, px + k * pw * 0.33, 0.43, pz + 0.2, 0, 0, 0, 0.015); for (let i = 0; i < 3; i++) b.box(TRIM, 0.03, 0.2, 0.03, px + k * pw * (0.24 + i * 0.085), 0.32, pz + 0.2, 0, 0, 0, 0.01); });
    b.at(px, 0.985, D / 2 - 0.02, 0, 1, () => { b.box("#8E3630", pw + 0.14, 0.045, 0.6, 0, -0.08, 0.28, 0, 0.3, 0, 0.02); K.shingles(b, pw + 0.16, 0.6, 0.3, 4, 7, ROOF, 9, 0, 0, 0); });
    /* door and windows */
    b.box(TRIM, 0.38, 0.62, 0.05, px, 0.5, D / 2 + 0.0, 0, 0, 0, 0.02).box("#2E8C8A", 0.29, 0.55, 0.06, px, 0.48, D / 2 + 0.01, 0, 0, 0, 0.03).put(bit(), "#F6C94A", px + 0.09, 0.47, D / 2 + 0.05, 0, 0, 0, 0.022);
    window2(b, 0.3, 0.32, -0.64, 0.58, D / 2 + 0.0, 0, TRIM, true);
    [-1, 1].forEach((sd) => b.box("#2E8C8A", 0.1, 0.36, 0.035, -0.64 + sd * 0.24, 0.58, D / 2 + 0.01, 0, 0, 0, 0.015));
    [-1, 1].forEach((sd) => { window2(b, 0.28, 0.32, sd * (W / 2 - 0.005), 0.58, 0.28, sd * Math.PI / 2, TRIM, sd > 0); window2(b, 0.28, 0.32, sd * (W / 2 - 0.005), 0.58, -0.28, sd * Math.PI / 2, TRIM, sd > 0); window2(b, 0.2, 0.22, sd * (W / 2 - 0.02), 1.1, 0, sd * Math.PI / 2, TRIM); });
    return b;
  };

  /* The windmill, 3.4 tall. Returns the standing part; K.sails builds the turning part around its own middle.
     The front faces +z, and the sails turn at K.mill.hub. */
  K.mill = function (b) {
    const CREAM = rgb("#FFF0D6"), WARM = rgb("#E9CFA6"), r = V.rnd(8), WOOD = "#9A6540", LITE = "#C08A5A";
    b.put(K.turn([[0.44, 2.3], [0.46, 2.2], [0.52, 1.8], [0.6, 1.2], [0.67, 0.75], [0.74, 0.3], [0.78, 0]], 22, (u, v) => times(blend(CREAM, WARM, v * v * 0.8), 0.96 + 0.07 * noise(u * 14, v * 9))), null, 0, 0, 0);
    /* stones at the foot, and a few showing through the plaster */
    for (let j = 0; j < 3; j++) for (let i = 0; i < 15; i++) { const a = (i + (j % 2) * 0.5) / 15 * TAU, R = 0.785 - j * 0.028; b.put(K.rbox(0.33, 0.19, 0.16, 0.06), times(rgb(["#B7AB9F", "#A0958E", "#CABDAC", "#AD9E90"][Math.floor(r() * 4)]), 0.94 + r() * 0.12), Math.cos(a) * R, 0.09 + j * 0.165, Math.sin(a) * R, -a + Math.PI / 2); }
    [[0.9, 1.5], [2.6, 1.0], [2.2, 1.85], [0.2, 1.05], [-0.5, 1.75]].forEach(([a, y]) => { const R = mix(0.76, 0.46, y / 2.25); b.put(K.rbox(0.2, 0.1, 0.06, 0.03), "#C4B5A2", Math.cos(a) * R, y, Math.sin(a) * R, -a + Math.PI / 2).put(K.rbox(0.13, 0.09, 0.06, 0.03), "#B3A593", Math.cos(a + 0.2) * R, y - 0.1, Math.sin(a + 0.2) * R, -a + Math.PI / 2); });
    /* balcony */
    b.put(K.turn([[0.6, 1.1], [0.92, 1.1], [0.94, 1.07], [0.92, 1.03], [0.6, 1.03]], 24, (u) => times(rgb(LITE), Math.floor(u * 24) % 2 ? 1.0 : 0.9)), null);
    for (let i = 0; i < 14; i++) { const a = i / 14 * TAU; b.box(LITE, 0.05, 0.28, 0.05, Math.cos(a) * 0.88, 1.22, Math.sin(a) * 0.88, -a, 0, 0, 0.015); if (i % 2) b.put(K.tube([[Math.cos(a) * 0.66, 0.78, Math.sin(a) * 0.66], [Math.cos(a) * 0.88, 1.04, Math.sin(a) * 0.88]], 0.032, 6), WOOD); }
    b.put(K.tube(Array.from({ length: 29 }, (_, i) => [Math.cos(i / 28 * TAU) * 0.88, 1.37, Math.sin(i / 28 * TAU) * 0.88]), 0.032, 6), LITE);
    /* cap */
    b.put(K.turn([[0.5, 2.36], [0.55, 2.32], [0.55, 2.24], [0.44, 2.2]], 22), WOOD);
    K.cone(b, 0.68, 0.72, 5, 15, "#A93A35", "#E0604A", 0, 2.28, 0);
    b.put(bit(), "#F6C94A", 0, 3.03, 0, 0, 0, 0, 0.065).put(K.turn([[0.02, 3.2], [0.03, 3.0]], 6), "#F6C94A");
    /* axle housing, door, windows */
    b.box(WOOD, 0.26, 0.26, 0.5, 0, 2.3, 0.45, 0, 0, 0, 0.06).put(K.turn([[0, 0.12], [0.07, 0.1], [0.085, 0], [0.085, -0.2]], 10), "#6E4630", 0, 2.3, 0.78, 0, Math.PI / 2);
    b.at(0, 0, 0, 0.0, 1, () => { b.box(LITE, 0.46, 0.76, 0.12, 0, 0.4, 0.735, 0, -0.1, 0, 0.05).box("#2E8C8A", 0.33, 0.64, 0.12, 0, 0.37, 0.76, 0, -0.1, 0, 0.05).put(bit(), "#F6C94A", 0.1, 0.36, 0.83, 0, 0, 0, 0.025).box("#C7BBAD", 0.56, 0.09, 0.24, 0, 0.045, 0.92, 0, 0, 0, 0.035); });
    [[-0.95, 1.62, 0.53], [0.95, 1.62, 0.53], [1.0, 0.82, 0.655]].forEach(([a, y, R]) => window2(b, 0.2, 0.26, Math.sin(a) * R, y, Math.cos(a) * R, a, "#FFFDF5"));
    /* sacks and a barrel by the wall */
    [[0.82, 0.62, 0.2], [1.0, 0.4, -0.4], [0.86, 0.5, 0.9]].forEach(([x, z, a], i) => b.put(K.blob([[0, 0, 0, 0.13], [0, 0.07, 0, 0.115], [0, -0.05, 0.02, 0.14]], "#B99566", "#F0DDB4", 12, 8, -0.13), null, x, 0.13 + (i === 2 ? 0.18 : 0), z, a).put(bit(), "#D9BE8C", x, 0.31 + (i === 2 ? 0.18 : 0), z, 0, 0, 0, 0.045));
    b.at(-0.86, 0, 0.55, 0, 1, () => K.barrel(b));
    return b;
  };
  K.mill.hub = [0, 2.3, 0.86];
  K.barrel = (b) => { b.put(K.turn([[0, 0.4], [0.13, 0.4], [0.14, 0.38], [0.175, 0.22], [0.165, 0.1], [0.14, 0]], 14, (u) => times(rgb("#B17A4B"), Math.floor(u * 14) % 2 ? 1 : 0.88)), null); [[0.09, 0.172], [0.31, 0.167]].forEach(([y, q]) => b.put(K.turn([[q - 0.03, y + 0.025], [q, y + 0.02], [q, y - 0.02], [q - 0.03, y - 0.025]], 14), "#6B6470")); return b; };
  K.sails = function (b) {
    const L = 1.5;
    for (let k = 0; k < 4; k++) {
      const a = k * Math.PI / 2, ca = Math.cos(a), sa = Math.sin(a), P = (x, y, z) => [x * ca - y * sa, x * sa + y * ca, z];
      const bar = (x0, y0, x1, y1, w, c, z) => { const q = P((x0 + x1) / 2, (y0 + y1) / 2, z || 0); b.put(K.rbox(Math.max(w, Math.abs(x1 - x0)), Math.max(w, Math.abs(y1 - y0)), w, w * 0.3), c, q[0], q[1], q[2], 0, 0, a); };
      bar(0, 0, 0, L, 0.075, "#8A5A3A");
      bar(0.36, 0.34, 0.36, L - 0.02, 0.042, "#A9724A"); bar(-0.1, 0.34, -0.1, L - 0.02, 0.042, "#A9724A");
      for (let i = 0; i < 6; i++) bar(-0.11, 0.35 + i * 0.226, 0.37, 0.35 + i * 0.226, 0.04, "#A9724A");
      /* cream cloth, puffed a little by the wind */
      const cloth = K.surf(4, 6, (u, v) => P(0.02 + u * 0.33, 0.36 + (1 - v) * (L - 0.4), 0.03 + 0.06 * Math.sin(u * Math.PI) * Math.sin(v * Math.PI)), false, (u, v) => blend(rgb("#F3DFB8"), rgb("#FFF9EA"), Math.sin(u * Math.PI)));
      b.put(cloth, null);
    }
    b.put(K.turn([[0, 0.1], [0.08, 0.08], [0.12, 0], [0.11, -0.08]], 12), "#C9503F", 0, 0, 0.03, 0, Math.PI / 2);
    return b;
  };
})();
