/* ---------------------------------------------------------------------------------------------------------------------------
   The "My story" page in 3D (story.html). A soft robot that knows nothing sits in a dark room of unlabeled data, walks through a
   glowing labeling frame, lights up, passes my projects one by one, looks back at an archive and waves at the end.

   It draws what js/main.js tells it to: window.SanjidStory.mount(page, ctx) returns { highlight(kind, i), destroy() } (or null if
   anything fails; the page then shows the still robot). ctx.g() is the timeline: 0 to 6, one unit per scene, read from where the
   page is scrolled. Everything on screen (camera, robot, eyes, lights, fog, fragments, stations) is a plain function of that one
   number, so scrolling back gives back exactly what was there before. Only small things (breathing, blinking, floating, the wave)
   use the clock.

   What is in the scene comes from content.js through ctx: stations from every project in work.categories, archive cards from their
   close-ups and certifications, big figures from hero.facts, tags from story.labels, frame labels from process.steps. Nothing is
   written here by hand about a project.

   three.js is the copy inside js/lanyard.js (window.SanjidLanyard.THREE); no second copy. The robot is built in code in makeRobot()
   and nowhere else, so a real model can replace that one function later (see README.md). No local image is ever uploaded to WebGL:
   every texture is drawn on a canvas, from SVG text or from 2D drawing.
   --------------------------------------------------------------------------------------------------------------------------- */
(function () {
  "use strict";
  var T = null; /* three.js: the copy inside js/lanyard.js; both files load at the same time, so it is picked up when the story mounts */
  var doc = document;

  /* ---------- small helpers ---------- */
  function c01(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }
  function sm(t) { t = c01(t); return t * t * (3 - 2 * t); }
  function seg(g, a, b) { return c01((g - a) / (b - a)); }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function band(g, a, b, c, d) { return sm(seg(g, a, b)) * (1 - sm(seg(g, c, d))); }
  function rng(seed) {
    var s = seed >>> 0;
    return function () { s = (s + 0x6D2B79F5) | 0; var t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  }
  function cv(w, h) { var c = doc.createElement("canvas"); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c; }
  function rpath(x, a, b, w, h, r) {
    r = Math.min(r, w / 2, h / 2);
    x.beginPath(); x.moveTo(a + r, b); x.lineTo(a + w - r, b); x.quadraticCurveTo(a + w, b, a + w, b + r); x.lineTo(a + w, b + h - r);
    x.quadraticCurveTo(a + w, b + h, a + w - r, b + h); x.lineTo(a + r, b + h); x.quadraticCurveTo(a, b + h, a, b + h - r); x.lineTo(a, b + r);
    x.quadraticCurveTo(a, b, a + r, b); x.closePath();
  }
  function rrShape(w, h, r) {
    var s = new T.Shape(), x = -w / 2, y = -h / 2;
    s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r); s.lineTo(x + w, y + h - r);
    s.quadraticCurveTo(x + w, y + h, x + w - r, y + h); s.lineTo(x + r, y + h); s.quadraticCurveTo(x, y + h, x, y + h - r); s.lineTo(x, y + r);
    s.quadraticCurveTo(x, y, x + r, y);
    return s;
  }
  /* a smooth curve through keys [g, a, b, ...]: no overshoot, flat where neighbouring keys are equal */
  function track(keys) {
    var n = keys.length, m = keys[0].length - 1, tan = [], k, c;
    for (k = 0; k < n; k++) {
      tan[k] = [];
      for (c = 1; c <= m; c++) {
        var dp = k > 0 ? (keys[k][c] - keys[k - 1][c]) / (keys[k][0] - keys[k - 1][0]) : 0, dn = k < n - 1 ? (keys[k + 1][c] - keys[k][c]) / (keys[k + 1][0] - keys[k][0]) : 0;
        tan[k][c] = (k === 0 || k === n - 1 || dp * dn <= 0) ? 0 : 2 * dp * dn / (dp + dn);
      }
    }
    return function (g, out) {
      var i = 0, a, b, h, t, t2, t3, c2;
      if (g <= keys[0][0]) { for (c2 = 1; c2 <= m; c2++) { out[c2 - 1] = keys[0][c2]; } return out; }
      if (g >= keys[n - 1][0]) { for (c2 = 1; c2 <= m; c2++) { out[c2 - 1] = keys[n - 1][c2]; } return out; }
      while (g > keys[i + 1][0]) { i++; }
      a = keys[i]; b = keys[i + 1]; h = b[0] - a[0]; t = (g - a[0]) / h; t2 = t * t; t3 = t2 * t;
      var h00 = 2 * t3 - 3 * t2 + 1, h10 = t3 - 2 * t2 + t, h01 = -2 * t3 + 3 * t2, h11 = t3 - t2;
      for (c2 = 1; c2 <= m; c2++) { out[c2 - 1] = h00 * a[c2] + h10 * h * tan[i][c2] + h01 * b[c2] + h11 * h * tan[i + 1][c2]; }
      return out;
    };
  }
  function idle(fn) { if (window.requestIdleCallback) { window.requestIdleCallback(fn, { timeout: 900 }); } else { setTimeout(fn, 40); } }

  /* ---------- SVG text to a canvas ----------
     The site's illustrations are styled by css/style.css (classes like .v-box), which an SVG used as an image cannot see. So each one
     is put on the page out of sight, every style it ends up with is written onto its elements, and only then it is drawn. */
  var SPROPS = ["fill", "fill-opacity", "fill-rule", "stroke", "stroke-width", "stroke-opacity", "stroke-dasharray", "stroke-dashoffset", "stroke-linecap", "stroke-linejoin",
    "opacity", "stop-color", "stop-opacity", "font-family", "font-size", "font-weight", "font-style", "letter-spacing", "text-anchor", "transform", "transform-origin", "transform-box"];
  var scratch = null;
  function inlineSvg(markup, w, h) {
    if (!scratch) {
      scratch = doc.createElement("div");
      scratch.setAttribute("aria-hidden", "true");
      scratch.style.cssText = "position:fixed;left:-9999px;top:0;width:640px;height:360px;visibility:hidden;pointer-events:none;overflow:hidden";
      doc.body.appendChild(scratch);
    }
    scratch.innerHTML = markup;
    var svg = scratch.firstElementChild;
    if (!svg) { return ""; }
    var els = [svg].concat([].slice.call(svg.querySelectorAll("*"))), i, j, cs, s, v;
    for (i = 0; i < els.length; i++) {
      cs = window.getComputedStyle(els[i]);
      s = "";
      for (j = 0; j < SPROPS.length; j++) {
        v = cs.getPropertyValue(SPROPS[j]);
        if (!v || v === "normal" || v === "auto" || (SPROPS[j] === "transform" && v === "none")) { continue; }
        if (i === 0 && (SPROPS[j] === "transform" || SPROPS[j] === "opacity")) { continue; }
        s += SPROPS[j] + ":" + v + ";";
      }
      if (i > 0 || s) { els[i].setAttribute("style", s); }
    }
    svg.setAttribute("xmlns", "http://www.w3.org/2000/svg");
    svg.setAttribute("width", w);
    svg.setAttribute("height", h);
    var out = new XMLSerializer().serializeToString(svg);
    scratch.innerHTML = "";
    return out;
  }
  function svgCanvas(markup, w, h) {
    return new Promise(function (ok) {
      var s;
      try { s = inlineSvg(markup, w, h); } catch (e) { ok(null); return; }
      if (!s) { ok(null); return; }
      var im = new Image();
      im.onload = function () { try { var c = cv(w, h); c.getContext("2d").drawImage(im, 0, 0, w, h); ok(c); } catch (e) { ok(null); } };
      im.onerror = function () { ok(null); };
      im.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(s);
    });
  }

  /* ---------- the fullscreen passes (bloom and the final picture) ---------- */
  var VERT = "varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }";
  var FRAG_BRIGHT = "uniform sampler2D tMain; uniform vec2 uTexel; uniform float uThr; varying vec2 vUv;" +
    "void main(){ vec3 c = texture2D(tMain, vUv + vec2(-1.0,-1.0)*uTexel).rgb + texture2D(tMain, vUv + vec2(1.0,-1.0)*uTexel).rgb + texture2D(tMain, vUv + vec2(-1.0,1.0)*uTexel).rgb + texture2D(tMain, vUv + vec2(1.0,1.0)*uTexel).rgb;" +
    "c *= 0.25; float l = max(max(c.r, c.g), c.b); float k = max(l - uThr, 0.0) / max(l, 0.0001); gl_FragColor = vec4(c * k, 1.0); }";
  var FRAG_BLUR = "uniform sampler2D tMap; uniform vec2 uDir; varying vec2 vUv;" +
    "void main(){ vec3 c = texture2D(tMap, vUv).rgb * 0.2270270270; c += (texture2D(tMap, vUv + uDir*1.3846153846).rgb + texture2D(tMap, vUv - uDir*1.3846153846).rgb) * 0.3162162162;" +
    "c += (texture2D(tMap, vUv + uDir*3.2307692308).rgb + texture2D(tMap, vUv - uDir*3.2307692308).rgb) * 0.0702702703; gl_FragColor = vec4(c, 1.0); }";
  var FRAG_OUT = "uniform sampler2D tMain; uniform sampler2D tBloom; uniform float uBloom; uniform vec3 uBg; varying vec2 vUv;" +
    "vec3 aces(vec3 x){ return clamp((x*(2.51*x+0.03))/(x*(2.43*x+0.59)+0.14), 0.0, 1.0); }" +
    "vec3 enc(vec3 c){ return mix(c*12.92, 1.055*pow(max(c, vec3(0.0)), vec3(1.0/2.4)) - 0.055, step(0.0031308, c)); }" +
    "float hash(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }" +
    "void main(){ vec3 c = texture2D(tMain, vUv).rgb + texture2D(tBloom, vUv).rgb * uBloom; vec2 q = vUv - 0.5; float v = 1.0 - dot(q, q) * 0.85;" +
    "vec3 t = aces(max(c - uBg, 0.0)) * v; vec3 o = enc(uBg + t * (1.0 - uBg)); o += (hash(gl_FragCoord.xy) - 0.5) / 255.0; gl_FragColor = vec4(o, 1.0); }";

  /* =========================================================================================================================
     mount
     ========================================================================================================================= */
  function mount(st, ctx) {
    var made = null;
    T = window.SanjidLanyard && window.SanjidLanyard.THREE;
    if (!T) { return null; }
    try { made = start(st, ctx); } catch (e) { if (window.console && console.warn) { console.warn("story: ", e); } return null; }
    return made;
  }

  function start(st, ctx) {
    var reduce = !!ctx.reduce, coarse = !window.matchMedia("(hover: hover) and (pointer: fine)").matches;
    var cs = window.getComputedStyle(doc.documentElement), fonts = ctx.fonts || {};
    function cssv(n, fb) { var v = cs.getPropertyValue(n).trim(); return v || fb; }
    function colr(n, fb) { try { return new T.Color(cssv(n, fb)); } catch (e) { return new T.Color(fb); } }
    var COL = { bg: colr("--bg", "#07080a"), sf: colr("--sf", "#0f1115"), sf2: colr("--sf2", "#16191e"), tx: colr("--tx", "#f2efe7"), mu: colr("--mu", "#aeaca3"), ac: colr("--ac", "#6fe3a9"), ink: colr("--ac-ink", "#04170e") };
    var TYPE = { video: colr("--fl-video", "#ab9dff"), audio: colr("--fl-audio", "#6fe3a9"), text: colr("--fl-text", "#f2b65e"), image: colr("--fl-image", "#ff7d8c") };
    function css(c) { return "#" + c.getHexString(); }
    var P = ctx.projects || [], N = P.length, pcol = P.map(function (e) { return (TYPE[e.type] || COL.ac).clone(); });
    var ptype = P.map(function (e) { return e.type || ""; });

    /* ---- the world's layout: the robot walks +z toward the camera through the frame, then right (+x) past the stations ---- */
    var ZF = 3.2, ZW = 4.8, ZS = 2.25, X0 = 3.7, SP = 5.6, WKE = 0.4 / (0.6 * Math.max(N, 1) + 0.4);
    function sx(i) { return X0 + i * SP; }
    var XL = N ? sx(N - 1) : X0;
    function crossAt(g) { return ctx.cross(g - 2); }

    /* where the robot is for a given g (a pure function) */
    function pathAt(g, o) {
      var x = 0, z = 0, yaw = 0, q, T0, j, f, hold, last;
      if (g < 3) {
        if (g < 1.62) { z = 0; }
        else if (g < 2) { z = -0.55 * sm(seg(g, 1.62, 1.92)); }
        else {
          q = g - 2;
          if (q <= 0.46) { z = -0.55 + 2.75 * sm(seg(q, 0.0, 0.46)); }
          else if (q <= 0.56) { z = 2.2; }
          else if (q <= 0.82) { z = 2.2 + 2.2 * sm(seg(q, 0.56, 0.82)); }
          else { z = 4.4 + 0.4 * sm(seg(q, 0.82, 1)); }
          yaw = (Math.PI / 2) * sm(seg(q, 0.84, 1));
        }
        o.x = 0; o.z = z; o.yaw = yaw; return o;
      }
      z = ZW;
      if (g < 3 + WKE) { x = X0 * sm((g - 3) / WKE); yaw = Math.PI / 2; }
      else {
        /* the robot is at project j's station when its words appear, stays there, and walks on in the last part of its time */
        T0 = ctx.wkT(g - 3); j = Math.min(Math.max(N - 1, 0), Math.floor(T0 + 1e-9)); f = Math.min(1, T0 - j);
        if (g >= 4) { j = Math.max(N - 1, 0); f = 1; }
        last = j >= N - 1;
        x = sx(j) + (last ? 0 : SP * sm(seg(f, 0.6, 1)));
        hold = sm(seg(f, 0.06, 0.28)) * (last ? 1 : 1 - sm(seg(f, 0.5, 0.66)));
        yaw = (Math.PI / 2) * (1 - 0.5 * hold);
        if (g >= 4) { x = XL; yaw = Math.PI / 4; }
      }
      if (g > 4) { yaw = (Math.PI / 4) * (1 - sm(seg(g, 4.0, 4.35))); }
      o.x = x; o.z = z; o.yaw = yaw;
      return o;
    }
    /* how far the robot has walked by g, and how fast it is moving: they set the stride */
    var TB = 2400, tbD = new Float32Array(TB + 1), tbS = new Float32Array(TB + 1);
    (function () {
      var a = { x: 0, z: 0, yaw: 0 }, b = { x: 0, z: 0, yaw: 0 }, d = 0, i;
      pathAt(0, a);
      for (i = 0; i <= TB; i++) {
        pathAt(i / TB * 6, b);
        d += Math.sqrt((b.x - a.x) * (b.x - a.x) + (b.z - a.z) * (b.z - a.z)) + Math.abs(b.yaw - a.yaw) * 0.1;
        tbD[i] = d; a.x = b.x; a.z = b.z; a.yaw = b.yaw;
      }
      for (i = 0; i <= TB; i++) { var i0 = Math.max(0, i - 3), i1 = Math.min(TB, i + 3); tbS[i] = (tbD[i1] - tbD[i0]) / ((i1 - i0) * 6 / TB); }
    })();
    function tbAt(tb, g) { var u = c01(g / 6) * TB, i = Math.min(TB - 1, Math.floor(u)); return lerp(tb[i], tb[i + 1], u - i); }

    /* ---- camera, lights and fog by g ----
       camera: [offset x from the robot, y, z,  look-at x from the robot, y, z,  field of view] */
    var camTr = track([
      [0.00, -0.50, 0.62, 4.00, 0.00, 0.40, 0.00, 34],
      [0.95, -0.20, 0.58, 3.20, 0.00, 0.40, 0.00, 33],
      [1.28, 0.55, 0.95, 4.40, 0.00, 0.58, 0.00, 34],
      [1.72, 1.30, 1.55, 6.10, 0.00, 0.62, -0.30, 36],
      [2.02, 1.00, 1.40, 6.60, 0.00, 0.78, 0.60, 36],
      [2.46, 0.60, 1.20, 8.30, 0.00, 0.85, 2.40, 36],
      [2.74, 0.25, 1.05, 8.80, 0.00, 0.85, 3.40, 36],
      [3.00, 0.90, 1.30, 9.70, 0.55, 0.85, 4.40, 34],
      [4.00, 0.90, 1.30, 9.70, 0.55, 0.85, 4.40, 34],
      [4.35, -0.45, 1.55, 9.90, 0.20, 1.55, -1.00, 36],
      [4.95, -0.45, 1.55, 9.90, 0.20, 1.55, -1.00, 36],
      [5.12, -0.15, 1.10, 8.70, 0.05, 0.95, 4.60, 34],
      [5.38, 0.20, 0.80, 8.70, 0.00, 0.74, 4.80, 33],
      [6.00, 0.10, 0.70, 8.50, 0.00, 0.78, 4.80, 32]
    ]);
    /* phones: a taller, narrower picture, so the camera stands farther back in every scene */
    var shyTr = track([[0, 0.24], [2.6, 0.24], [3.0, 0.3], [3.9, 0.3], [4.3, 0.14], [4.9, 0.14], [5.3, 0.34], [6, 0.34]]);
    var dkTr = track([[0, 1.4], [1.0, 1.4], [1.5, 1.45], [2.0, 1.55], [2.8, 1.55], [3.0, 1.4], [4.0, 1.4], [4.6, 1.35], [5.4, 1.3], [6, 1.3]]);
    var shTr = track([[0, 0.20, 0], [1.0, 0.20, 0], [1.3, 0.16, 0.25], [1.9, 0.13, 0.25], [2.35, 0.13, 0], [2.7, 0.12, 0], [3.0, 0.20, 0], [4.0, 0.20, 0], [4.5, 0.08, 0], [5.0, 0.10, 0], [5.4, 0.20, 0], [6, 0.20, 0]]);
    /* environment: fog density, key light, rim light, mint part of the rim, portal light, ambient, bloom, haze */
    var envTr = track([
      [0.00, 0.110, 20, 1.4, 0.00, 0.0, 0.30, 0.40, 0.55],
      [1.00, 0.095, 24, 1.6, 0.00, 0.0, 0.36, 0.42, 0.60],
      [1.50, 0.062, 28, 1.8, 0.05, 0.0, 0.42, 0.45, 0.80],
      [2.00, 0.055, 28, 2.0, 0.10, 0.5, 0.40, 0.50, 0.85],
      [2.60, 0.052, 26, 2.2, 0.30, 4.0, 0.38, 0.60, 1.00],
      [3.00, 0.050, 24, 2.6, 0.60, 1.6, 0.36, 0.60, 0.90],
      [4.00, 0.046, 24, 2.8, 0.70, 0.0, 0.38, 0.62, 0.80],
      [5.00, 0.060, 26, 3.2, 0.85, 0.0, 0.40, 0.66, 0.85],
      [5.50, 0.072, 28, 4.4, 1.00, 0.0, 0.42, 0.80, 1.00],
      [6.00, 0.072, 28, 4.6, 1.00, 0.0, 0.42, 0.80, 1.00]
    ]);

    /* ---- the renderer ---- */
    var canvas = doc.createElement("canvas");
    canvas.className = "st-stage";
    canvas.setAttribute("aria-hidden", "true");
    var renderer = new T.WebGLRenderer({ canvas: canvas, antialias: false, alpha: false, powerPreference: "high-performance", stencil: false });
    if (!renderer.capabilities.isWebGL2) { renderer.dispose(); throw new Error("WebGL 2 needed"); }
    var disposed = false, still = null, stage = canvas;
    renderer.setClearColor(COL.bg, 1);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = T.PCFSoftShadowMap;
    renderer.toneMapping = T.NoToneMapping;
    canvas.addEventListener("webglcontextlost", function (e) { e.preventDefault(); if (!disposed) { ctx.fail(); } });
    var hdr = renderer.extensions.has("EXT_color_buffer_float") || renderer.extensions.has("EXT_color_buffer_half_float");
    var RTT = hdr ? T.HalfFloatType : T.UnsignedByteType, MS = hdr && renderer.capabilities.maxSamples >= 4 ? 4 : 0;
    var rtOpt = { type: RTT, minFilter: T.LinearFilter, magFilter: T.LinearFilter, depthBuffer: false, stencilBuffer: false };
    var rtMain = new T.WebGLRenderTarget(4, 4, { type: RTT, minFilter: T.LinearFilter, magFilter: T.LinearFilter, depthBuffer: true, stencilBuffer: false, samples: MS });
    var rtA = new T.WebGLRenderTarget(4, 4, rtOpt), rtB = new T.WebGLRenderTarget(4, 4, rtOpt);
    var fsGeo = new T.BufferGeometry();
    fsGeo.setAttribute("position", new T.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));
    fsGeo.setAttribute("uv", new T.BufferAttribute(new Float32Array([0, 0, 2, 0, 0, 2]), 2));
    var fsMesh = new T.Mesh(fsGeo, null), fsScene = new T.Scene(), fsCam = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    fsMesh.frustumCulled = false; fsScene.add(fsMesh);
    function shader(frag, uniforms) { return new T.ShaderMaterial({ vertexShader: VERT, fragmentShader: frag, uniforms: uniforms, depthTest: false, depthWrite: false }); }
    var uThr = RTT === T.HalfFloatType ? 0.85 : 0.7;
    var mBright = shader(FRAG_BRIGHT, { tMain: { value: null }, uTexel: { value: new T.Vector2() }, uThr: { value: uThr } });
    var mBlur = shader(FRAG_BLUR, { tMap: { value: null }, uDir: { value: new T.Vector2() } });
    var mOut = shader(FRAG_OUT, { tMain: { value: null }, tBloom: { value: null }, uBloom: { value: 0.5 }, uBg: { value: COL.bg.clone() } });
    function pass(mat, target) { fsMesh.material = mat; renderer.setRenderTarget(target); renderer.render(fsScene, fsCam); }
    stage.style.pointerEvents = "none";
    st.insertBefore(canvas, st.firstChild);

    /* ---- quality: pixel ratio, bloom, shadows; a step down when frames run long ---- */
    var Q = { bloom: true, shadow: true, scale: 1, size: 1 }, W = 1, H = 1, phone = false, PR = 1;
    function layout() {
      W = Math.max(2, canvas.clientWidth || window.innerWidth); H = Math.max(2, canvas.clientHeight || window.innerHeight);
      phone = W < 760;
      PR = Math.min(window.devicePixelRatio || 1, phone ? 1.25 : 1.5) * Q.scale;
      renderer.setPixelRatio(PR);
      renderer.setSize(W, H, false);
      var bw = Math.max(2, Math.round(W * PR)), bh = Math.max(2, Math.round(H * PR)), hw = Math.max(2, bw >> 1), hh = Math.max(2, bh >> 1);
      rtMain.setSize(bw, bh); rtA.setSize(hw, hh); rtB.setSize(hw, hh);
      mBright.uniforms.uTexel.value.set(0.5 / bw, 0.5 / bh);
      key.shadow.mapSize.set(phone ? 512 : 1024, phone ? 512 : 1024);
      if (key.shadow.map) { key.shadow.map.dispose(); key.shadow.map = null; }
    }

    /* =====================================================================================================================
       textures
       ===================================================================================================================== */
    var aniso = Math.min(8, renderer.capabilities.getMaxAnisotropy ? renderer.capabilities.getMaxAnisotropy() : 1);
    var made = [];
    function ctex(c, linear) {
      var t = new T.CanvasTexture(c);
      t.colorSpace = linear ? T.NoColorSpace : T.SRGBColorSpace; t.anisotropy = aniso; t.generateMipmaps = true; t.minFilter = T.LinearMipmapLinearFilter;
      made.push(t); return t;
    }
    function F(kind, px, w) { return (w || 400) + " " + px + "px " + (kind === "serif" ? fonts.serif : kind === "mono" ? fonts.mono : fonts.sans); }
    function glowTex() {
      var c = cv(128, 128), x = c.getContext("2d"), g = x.createRadialGradient(64, 64, 0, 64, 64, 64);
      g.addColorStop(0, "rgba(255,255,255,1)"); g.addColorStop(0.25, "rgba(255,255,255,.45)"); g.addColorStop(0.6, "rgba(255,255,255,.1)"); g.addColorStop(1, "rgba(255,255,255,0)");
      x.fillStyle = g; x.fillRect(0, 0, 128, 128); return ctex(c);
    }
    function ringTex() {
      var c = cv(256, 256), x = c.getContext("2d"), g = x.createRadialGradient(128, 128, 60, 128, 128, 128);
      g.addColorStop(0, "rgba(255,255,255,0)"); g.addColorStop(0.62, "rgba(255,255,255,.0)"); g.addColorStop(0.8, "rgba(255,255,255,.9)"); g.addColorStop(0.9, "rgba(255,255,255,.25)"); g.addColorStop(1, "rgba(255,255,255,0)");
      x.fillStyle = g; x.fillRect(0, 0, 256, 256); return ctex(c);
    }
    function padTex() { /* a floor pad: soft disc with a ring */
      var c = cv(256, 256), x = c.getContext("2d"), g = x.createRadialGradient(128, 128, 0, 128, 128, 128);
      g.addColorStop(0, "rgba(255,255,255,.34)"); g.addColorStop(0.55, "rgba(255,255,255,.12)"); g.addColorStop(0.8, "rgba(255,255,255,.04)"); g.addColorStop(1, "rgba(255,255,255,0)");
      x.fillStyle = g; x.fillRect(0, 0, 256, 256);
      x.strokeStyle = "rgba(255,255,255,.85)"; x.lineWidth = 4; x.beginPath(); x.arc(128, 128, 96, 0, 6.2832); x.stroke();
      x.strokeStyle = "rgba(255,255,255,.35)"; x.lineWidth = 2; x.beginPath(); x.arc(128, 128, 112, 0, 6.2832); x.stroke();
      return ctex(c);
    }
    function shaftTex() {
      var c = cv(64, 256), x = c.getContext("2d"), g = x.createLinearGradient(0, 0, 64, 0), v = x.createLinearGradient(0, 0, 0, 256);
      g.addColorStop(0, "rgba(255,255,255,0)"); g.addColorStop(0.5, "rgba(255,255,255,1)"); g.addColorStop(1, "rgba(255,255,255,0)");
      x.fillStyle = g; x.fillRect(0, 0, 64, 256);
      x.globalCompositeOperation = "destination-in"; v.addColorStop(0, "rgba(0,0,0,0)"); v.addColorStop(0.3, "rgba(0,0,0,1)"); v.addColorStop(0.75, "rgba(0,0,0,.6)"); v.addColorStop(1, "rgba(0,0,0,0)");
      x.fillStyle = v; x.fillRect(0, 0, 64, 256); return ctex(c);
    }
    function gridTex() {
      var c = cv(256, 256), x = c.getContext("2d");
      x.fillStyle = "#000"; x.fillRect(0, 0, 256, 256); x.fillStyle = "#fff"; x.fillRect(0, 0, 256, 2); x.fillRect(0, 0, 2, 256);
      var t = ctex(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(120, 120); return t;
    }
    function fuzzNormal() { /* the plush: a soft fine grain in the normals */
      var n = 128, c = cv(n, n), x = c.getContext("2d"), h = new Float32Array(n * n), b = new Float32Array(n * n), r = rng(7), i, j, k, d = x.createImageData(n, n);
      for (i = 0; i < n * n; i++) { h[i] = r(); }
      for (j = 0; j < n; j++) { for (i = 0; i < n; i++) {
        var s = 0; for (k = -1; k <= 1; k++) { for (var l = -1; l <= 1; l++) { s += h[((j + k + n) % n) * n + (i + l + n) % n]; } } b[j * n + i] = s / 9;
      } }
      for (j = 0; j < n; j++) { for (i = 0; i < n; i++) {
        var dx = (b[j * n + (i + 1) % n] - b[j * n + (i + n - 1) % n]) * 9, dy = (b[((j + 1) % n) * n + i] - b[((j + n - 1) % n) * n + i]) * 9, len = Math.sqrt(dx * dx + dy * dy + 1), p = (j * n + i) * 4;
        d.data[p] = (-dx / len * 0.5 + 0.5) * 255; d.data[p + 1] = (dy / len * 0.5 + 0.5) * 255; d.data[p + 2] = (1 / len * 0.5 + 0.5) * 255; d.data[p + 3] = 255;
      } }
      x.putImageData(d, 0, 0);
      var t = ctex(c, true); t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(5, 5); return t;
    }
    var glow = glowTex(), ring = ringTex(), pad = padTex(), shaft = shaftTex();

    /* =====================================================================================================================
       the scene, lights, floor, haze
       ===================================================================================================================== */
    var scene = new T.Scene();
    scene.background = COL.bg;
    scene.fog = new T.FogExp2(COL.bg.clone(), 0.1);
    var camera = new T.PerspectiveCamera(34, 1, 0.1, 140);
    try { /* a small studio for the reflections: three soft boxes in the dark */
      var envS = new T.Scene(), eb = function (w, h, px, py, pz, col, k) {
        var m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: new T.Color(col).multiplyScalar(k), side: T.DoubleSide }));
        m.position.set(px, py, pz); m.lookAt(0, 0, 0); envS.add(m);
      };
      envS.background = new T.Color(0x030406);
      eb(7, 3.5, -5, 5, 4, 0xbcd0ff, 5); eb(3, 7, 6, 2, -4, COL.ac.getHex(), 3); eb(9, 2, 0, 7, 1, 0xffffff, 2.4); eb(5, 2, 0, 1, 7, 0x8fa0c0, 1);
      var pm = new T.PMREMGenerator(renderer), eRT = pm.fromScene(envS, 0.03);
      scene.environment = eRT.texture; scene.environmentIntensity = 0.32; pm.dispose();
      made.push(eRT);
    } catch (e) {}
    var amb = new T.AmbientLight(0x8fa4c8, 0.3), key = new T.SpotLight(0xd6e4ff, 60, 0, 0.5, 1, 1.4), rimA = new T.DirectionalLight(0xbcd0ff, 1.4), rimB = new T.DirectionalLight(COL.ac.getHex(), 0.6), portalL = new T.PointLight(COL.ac.getHex(), 0, 9, 2);
    key.castShadow = true; key.shadow.bias = -0.0005; key.shadow.normalBias = 0.02; key.shadow.radius = 4; key.shadow.camera.near = 1; key.shadow.camera.far = 18;
    scene.add(amb, key, key.target, rimA, rimA.target, rimB, rimB.target, portalL);
    var floor = new T.Mesh(new T.PlaneGeometry(220, 220), new T.MeshStandardMaterial({ color: 0x08090c, roughness: 0.92, metalness: 0, emissive: 0xffffff, emissiveMap: gridTex(), emissiveIntensity: 0.03 }));
    floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);

    var shafts = [], motes;
    [[-0.9, 2.1, -0.9, 1.5, 7.5, 0.34, 0.09], [0.3, 2.4, -2.0, 1.1, 8.5, 0.26, 0.07], [1.5, 2.0, -0.2, 1.8, 7, 0.4, 0.06]].forEach(function (s) {
      var sp = new T.Sprite(new T.SpriteMaterial({ map: shaft, color: 0xcfe0ff, rotation: s[5], transparent: true, opacity: s[6], depthWrite: false, blending: T.AdditiveBlending, fog: false }));
      sp.scale.set(s[3], s[4], 1); sp.userData = { o: s }; scene.add(sp); shafts.push(sp);
    });
    (function () {
      var n = 150, pos = new Float32Array(n * 3), r = rng(11), g = new T.BufferGeometry(), i;
      for (i = 0; i < n; i++) { pos[i * 3] = (r() - 0.5) * 14; pos[i * 3 + 1] = r() * 4.6; pos[i * 3 + 2] = (r() - 0.5) * 16; }
      g.setAttribute("position", new T.BufferAttribute(pos, 3));
      motes = new T.Points(g, new T.PointsMaterial({ map: glow, color: 0xb8c8ec, size: 0.07, transparent: true, opacity: 0.5, depthWrite: false, blending: T.AdditiveBlending, sizeAttenuation: true, fog: false }));
      motes.frustumCulled = false; scene.add(motes);
    })();

    /* =====================================================================================================================
       the robot. Everything about it is in this one function, so a real model can replace it (README: "A real robot model").
       It returns { group, update(s) , ... }; the rest of the file only talks to that.
       ===================================================================================================================== */
    function makeRobot() {
      var root = new T.Group(), hips = new T.Group(), torso = new T.Group(), headG = new T.Group(), parts = [];
      var normal = fuzzNormal();
      var feltCol = COL.sf2.clone().lerp(COL.tx, 0.07);
      var felt = new T.MeshPhysicalMaterial({ color: feltCol, roughness: 0.94, metalness: 0, sheen: 0.8, sheenRoughness: 0.8, sheenColor: new T.Color(0x8794ae), normalMap: normal, normalScale: new T.Vector2(0.36, 0.36) });
      var off = new T.MeshPhysicalMaterial({ color: COL.tx.clone().multiplyScalar(0.82), roughness: 0.82, metalness: 0, sheen: 0.7, sheenRoughness: 0.7, sheenColor: new T.Color(0xffffff), normalMap: normal, normalScale: new T.Vector2(0.3, 0.3) });
      var glass = new T.MeshPhysicalMaterial({ color: 0x030405, roughness: 0.1, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.06, envMapIntensity: 1 });
      var eyeMat = new T.MeshBasicMaterial({ color: 0xffffff, toneMapped: false, fog: false }), tipMat = new T.MeshBasicMaterial({ color: 0xffffff, toneMapped: false, fog: false });
      function mesh(geo, mat, parent, x, y, z) { var m = new T.Mesh(geo, mat); m.position.set(x || 0, y || 0, z || 0); m.castShadow = true; (parent || root).add(m); parts.push(m); return m; }

      root.add(hips); hips.add(torso);
      /* body: a pear, wide at the bottom */
      var prof = new T.SplineCurve([[0.001, -0.03], [0.1, -0.02], [0.17, 0.015], [0.213, 0.085], [0.234, 0.165], [0.226, 0.245], [0.192, 0.315], [0.146, 0.372], [0.1, 0.404], [0.001, 0.414]].map(function (p) { return new T.Vector2(p[0], p[1]); })).getPoints(30);
      mesh(new T.LatheGeometry(prof, 44), felt, torso, 0, 0, 0);
      var collar = mesh(new T.TorusGeometry(0.108, 0.012, 10, 40), off, torso, 0, 0.405, 0); collar.rotation.x = Math.PI / 2;
      /* chest screen: a dark screen in an off-white rim, an icon, a check and a pip per process step */
      var chest = new T.Group(); chest.position.set(0, 0.2, 0.2335); chest.rotation.x = -0.1; torso.add(chest);
      var cRim = mesh(new T.ShapeGeometry(rrShape(0.178, 0.126, 0.03), 6), off, chest, 0, 0, 0);
      var cScr = new T.Mesh(new T.ShapeGeometry(rrShape(0.156, 0.104, 0.024), 6), new T.MeshBasicMaterial({ color: 0x05070a, toneMapped: false })); cScr.position.z = 0.003; chest.add(cScr);
      var iconMat = new T.MeshBasicMaterial({ transparent: true, depthWrite: false, toneMapped: false, opacity: 0, fog: false }), checkMat = new T.MeshBasicMaterial({ transparent: true, depthWrite: false, toneMapped: false, opacity: 0, fog: false });
      var icon = new T.Mesh(new T.PlaneGeometry(0.066, 0.066), iconMat); icon.position.set(0, 0.012, 0.0045); chest.add(icon);
      var check = new T.Mesh(new T.PlaneGeometry(0.066, 0.066), checkMat); check.position.set(0, 0.012, 0.0045); chest.add(check);
      var pips = [], npip = Math.max(1, (ctx.steps || []).length), pi;
      for (pi = 0; pi < npip; pi++) {
        var pm2 = new T.MeshBasicMaterial({ color: 0x20262e, toneMapped: false, fog: false }), pp = new T.Mesh(new T.CircleGeometry(0.0068, 12), pm2);
        pp.position.set((pi - (npip - 1) / 2) * 0.021, -0.04, 0.0048); chest.add(pp); pips.push(pm2);
      }
      /* head: a large soft ellipsoid, a glossy dark face screen set into a light rim, two glowing eyes */
      torso.add(headG); headG.position.set(0, 0.6, 0.01);
      var HR = { x: 0.325, y: 0.262, z: 0.285 };
      var head = mesh(new T.SphereGeometry(1, 48, 32), felt, headG, 0, 0, 0); head.scale.set(HR.x, HR.y, HR.z);
      function visorGeo(A, B, so, nu, nv) {
        var pos = [], nor = [], idx = [], ix, iy, u, v, nn, mm, k, ph, th, x, y, z, l;
        for (iy = 0; iy <= nv; iy++) { for (ix = 0; ix <= nu; ix++) {
          u = ix / nu * 2 - 1; v = iy / nv * 2 - 1;
          nn = Math.pow(Math.pow(Math.abs(u), 4) + Math.pow(Math.abs(v), 4), 0.25); mm = Math.max(Math.abs(u), Math.abs(v)); k = nn > 0 ? mm / nn : 0;
          ph = u * k * A; th = v * k * B;
          x = HR.x * Math.sin(ph) * Math.cos(th); y = HR.y * Math.sin(th); z = HR.z * Math.cos(ph) * Math.cos(th);
          pos.push(x * so, y * so, z * so);
          var nx = x / (HR.x * HR.x), ny = y / (HR.y * HR.y), nz = z / (HR.z * HR.z); l = Math.sqrt(nx * nx + ny * ny + nz * nz) || 1; nor.push(nx / l, ny / l, nz / l);
        } }
        for (iy = 0; iy < nv; iy++) { for (ix = 0; ix < nu; ix++) { var a = iy * (nu + 1) + ix, b = a + 1, c = a + nu + 2, d = a + nu + 1; idx.push(a, b, c, a, c, d); } }
        var g = new T.BufferGeometry();
        g.setAttribute("position", new T.Float32BufferAttribute(pos, 3)); g.setAttribute("normal", new T.Float32BufferAttribute(nor, 3)); g.setIndex(idx); return g;
      }
      mesh(visorGeo(1.0, 0.6, 1.006, 28, 14), off, headG, 0, 0, 0);
      mesh(visorGeo(0.93, 0.53, 1.014, 28, 14), glass, headG, 0, 0, 0);
      function headPoint(ph, th, so, out) { out.p.set(HR.x * Math.sin(ph) * Math.cos(th) * so, HR.y * Math.sin(th) * so, HR.z * Math.cos(ph) * Math.cos(th) * so); out.n.set(out.p.x / (HR.x * HR.x), out.p.y / (HR.y * HR.y), out.p.z / (HR.z * HR.z)).normalize(); return out; }
      var eyes = [], eyeGeo = new T.ShapeGeometry(rrShape(0.074, 0.104, 0.034), 8), glowMat = new T.SpriteMaterial({ map: glow, color: 0xffffff, transparent: true, opacity: 0.5, depthWrite: false, blending: T.AdditiveBlending, fog: false });
      [-1, 1].forEach(function (sd) {
        var o = { p: new T.Vector3(), n: new T.Vector3() }, eg = new T.Group();
        headPoint(sd * 0.4, 0.02, 1.02, o);
        eg.position.copy(o.p); eg.quaternion.setFromUnitVectors(new T.Vector3(0, 0, 1), o.n); headG.add(eg);
        var em = new T.Mesh(eyeGeo, eyeMat); eg.add(em);
        var gl = new T.Sprite(glowMat); gl.scale.set(0.3, 0.3, 1); gl.position.z = 0.02; eg.add(gl);
        eyes.push(eg);
      });
      /* antenna with a glowing tip */
      mesh(new T.CylinderGeometry(0.011, 0.014, 0.13, 10), off, headG, 0, HR.y + 0.055, 0);
      var tip = new T.Mesh(new T.SphereGeometry(0.03, 16, 12), tipMat); tip.position.set(0, HR.y + 0.135, 0); headG.add(tip);
      var tipGlow = new T.Sprite(new T.SpriteMaterial({ map: glow, color: 0xffffff, transparent: true, opacity: 0.7, depthWrite: false, blending: T.AdditiveBlending, fog: false })); tipGlow.scale.set(0.24, 0.24, 1); tip.add(tipGlow);
      /* arms and legs on pivots; hands and soles are the warm off-white */
      var arms = [], legs = [];
      [-1, 1].forEach(function (sd) {
        var sh = new T.Group(); sh.position.set(sd * 0.262, 0.31, 0); torso.add(sh);
        mesh(new T.CapsuleGeometry(0.054, 0.13, 6, 14), felt, sh, 0, -0.095, 0); mesh(new T.SphereGeometry(0.066, 20, 14), off, sh, 0, -0.205, 0);
        arms.push(sh);
        var hp = new T.Group(); hp.position.set(sd * 0.125, -0.02, 0); hips.add(hp);
        mesh(new T.CapsuleGeometry(0.066, 0.11, 6, 14), felt, hp, 0, -0.1, 0);
        var ft = mesh(new T.SphereGeometry(1, 20, 14), off, hp, 0, -0.262, 0.03); ft.scale.set(0.082, 0.046, 0.118);
        legs.push(hp);
      });
      /* the cable on its back: a tube that hangs, swings with the walk and lies on the floor when it sits */
      var CN = 14, RS = 6, cpos = new Float32Array((CN + 1) * RS * 3), cnor = new Float32Array((CN + 1) * RS * 3), cidx = [], ci, cj;
      for (ci = 0; ci < CN; ci++) { for (cj = 0; cj < RS; cj++) { var a0 = ci * RS + cj, b0 = ci * RS + (cj + 1) % RS, c0 = (ci + 1) * RS + (cj + 1) % RS, d0 = (ci + 1) * RS + cj; cidx.push(a0, b0, c0, a0, c0, d0); } }
      var cg = new T.BufferGeometry(); cg.setAttribute("position", new T.BufferAttribute(cpos, 3).setUsage(T.DynamicDrawUsage)); cg.setAttribute("normal", new T.BufferAttribute(cnor, 3).setUsage(T.DynamicDrawUsage)); cg.setIndex(cidx);
      var cable = new T.Mesh(cg, new T.MeshStandardMaterial({ color: 0x2a2f37, roughness: 0.55, metalness: 0.2 })); cable.frustumCulled = false; cable.castShadow = true; hips.add(cable); parts.push(cable);
      var plug = new T.Mesh(new T.SphereGeometry(0.026, 12, 10), off); plug.castShadow = true; hips.add(plug); parts.push(plug);
      var cpts = [], cp;
      for (cp = 0; cp <= CN; cp++) { cpts.push(new T.Vector3()); }
      function cableUpdate(t, ph, walk, sit, hipsY) {
        var i, j, p, q, tx, ty, tz, l, nx, ny, nz, bx, by, bz, ang, hang, lie, off2;
        for (i = 0; i <= CN; i++) {
          p = cpts[i]; q = i / CN;
          var sway = Math.sin(t * 1.3 - q * 2.2) * 0.012 * q + Math.sin(ph - q * 1.6) * 0.05 * q * walk;
          hang = { x: sway, y: 0.14 - q * 0.36 - 0.02 * Math.sin(q * 3), z: -0.215 - Math.sin(q * 2.6) * 0.075 - walk * 0.1 * q };
          lie = { x: Math.sin(q * 4.2) * 0.11 * q + sway, y: -hipsY + 0.012, z: -0.22 - q * 0.62 };
          p.set(lerp(hang.x, lie.x, sit), lerp(hang.y, lie.y, sit), lerp(hang.z, lie.z, sit));
        }
        for (i = 0; i <= CN; i++) {
          var a1 = cpts[Math.max(0, i - 1)], b1 = cpts[Math.min(CN, i + 1)];
          tx = b1.x - a1.x; ty = b1.y - a1.y; tz = b1.z - a1.z; l = Math.sqrt(tx * tx + ty * ty + tz * tz) || 1; tx /= l; ty /= l; tz /= l;
          /* two sides at right angles to the cable */
          nx = 0; ny = -tz; nz = ty; l = Math.sqrt(ny * ny + nz * nz); if (l < 1e-4) { nx = 0; ny = 1; nz = 0; } else { ny /= l; nz /= l; }
          bx = ty * nz - tz * ny; by = tz * nx - tx * nz; bz = tx * ny - ty * nx;
          var rad = 0.0125 * (i === 0 ? 1.4 : 1);
          for (j = 0; j < RS; j++) {
            ang = j / RS * 6.2832; var cx = Math.cos(ang), sy = Math.sin(ang), k3 = (i * RS + j) * 3;
            cnor[k3] = nx * cx + bx * sy; cnor[k3 + 1] = ny * cx + by * sy; cnor[k3 + 2] = nz * cx + bz * sy;
            cpos[k3] = cpts[i].x + cnor[k3] * rad; cpos[k3 + 1] = cpts[i].y + cnor[k3 + 1] * rad; cpos[k3 + 2] = cpts[i].z + cnor[k3 + 2] * rad;
          }
        }
        cg.attributes.position.needsUpdate = true; cg.attributes.normal.needsUpdate = true;
        plug.position.copy(cpts[CN]);
      }
      /* the pose: s holds everything the story sets, in plain numbers */
      var eyeCol = new T.Color(), tipCol = new T.Color(), blinkAt = 2.4, blink = 0, last = 0;
      function update(s, t) {
        var sit = s.sit, ph = s.phase, w = s.walk, bob = Math.abs(Math.sin(ph)) * 0.02 * w, br = Math.sin(t * 1.7) * 0.5 + 0.5, hy;
        root.rotation.y = s.yaw; root.position.set(s.x, 0, s.z);
        hy = lerp(0.3, 0.105, sit);
        hips.position.y = hy + bob;
        torso.rotation.z = Math.sin(ph) * 0.045 * w; torso.rotation.x = 0.05 * w + s.lean + sit * 0.06; torso.rotation.y = Math.sin(ph) * 0.05 * w;
        torso.scale.set(1 + br * 0.006, 1 + br * 0.014, 1 + br * 0.006);
        legs[0].rotation.x = lerp(Math.sin(ph) * 0.55 * w, -1.38, sit); legs[1].rotation.x = lerp(-Math.sin(ph) * 0.55 * w, -1.32, sit);
        legs[0].rotation.z = -0.13 * sit; legs[1].rotation.z = 0.13 * sit;
        arms[0].rotation.x = lerp(-Math.sin(ph) * 0.62 * w, -0.5, sit); arms[1].rotation.x = lerp(Math.sin(ph) * 0.62 * w, -0.45, sit);
        arms[0].rotation.z = -0.16 - sit * 0.25; arms[1].rotation.z = 0.16 + sit * 0.25;
        if (s.wave > 0.001) { /* the arm on the screen's right goes up and waves */
          arms[1].rotation.x = lerp(arms[1].rotation.x, 0, s.wave);
          arms[1].rotation.z = lerp(arms[1].rotation.z, 2.45 + 0.3 * Math.sin(s.waveT * 8.5), s.wave);
          torso.rotation.z += s.wave * -0.04;
        }
        headG.rotation.y = s.headYaw; headG.rotation.x = s.headPitch; headG.rotation.z = s.headRoll;
        /* eyes: colour and glow, and a blink now and then */
        if (!s.fixed) { if (t > blinkAt) { blink = 1; blinkAt = t + 2.2 + ((t * 7.31) % 1) * 3.4; last = t; } }
        var bl = blink > 0 ? Math.sin(c01((t - last) / 0.16) * Math.PI) : 0; if (t - last > 0.16) { blink = 0; }
        eyeCol.copy(s.eye); eyeMat.color.copy(eyeCol).multiplyScalar(s.eyeK); glowMat.color.copy(eyeCol).multiplyScalar(0.8); glowMat.opacity = 0.42 * s.eyeA;
        eyes[0].scale.y = eyes[1].scale.y = 1 - 0.92 * bl; eyes[0].children[0].scale.x = eyes[1].children[0].scale.x = 1;
        tipCol.copy(s.tip); tipMat.color.copy(tipCol).multiplyScalar(s.tipK);
        iconMat.opacity = s.icon; checkMat.opacity = s.check;
        for (var i = 0; i < pips.length; i++) { pips[i].color.copy(COL.ac).multiplyScalar(0.3 + 2.2 * s.pips[i]).lerp(new T.Color(0x20262e), 1 - s.pips[i]); }
        cableUpdate(t, ph, w, sit, hips.position.y);
      }
      function setIcon(map, col) { iconMat.map = map; iconMat.color.copy(col).multiplyScalar(2.2); iconMat.needsUpdate = true; }
      function setCheck(map) { checkMat.map = map; checkMat.color.copy(COL.ac).multiplyScalar(2.4); checkMat.needsUpdate = true; }
      return { group: root, update: update, setIcon: setIcon, setCheck: setCheck, parts: parts, head: headG, npips: npip, iconMat: iconMat };
    }
    var robot = makeRobot();
    scene.add(robot.group);

    /* chest icons, drawn from the same icon paths the page uses */
    var iconTex = {}, checkTex = null;
    function iconSvg(inner, col) { return '<svg viewBox="0 0 24 24" fill="none" stroke="' + col + '" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' + inner + "</svg>"; }
    function buildIcons() {
      var tasks = ["video", "audio", "text", "image"].map(function (k) {
        return svgCanvas(iconSvg((ctx.IC || {})[k] || "", "#ffffff"), 128, 128).then(function (c) { if (c) { iconTex[k] = ctex(c); } });
      });
      tasks.push(svgCanvas(iconSvg((ctx.IC || {}).check || "", "#ffffff"), 128, 128).then(function (c) { if (c) { checkTex = ctex(c); robot.setCheck(checkTex); } }));
      return Promise.all(tasks);
    }

    /* =====================================================================================================================
       the labeling frame (the portal): corner marks, a faint skin, a line on the floor, one label per process step
       ===================================================================================================================== */
    var frame = new T.Group(), FW = 1.7, FH = 1.95;
    frame.position.set(0, 0, ZF);
    scene.add(frame);
    var frameMat = new T.MeshBasicMaterial({ color: COL.ac.clone().multiplyScalar(2.6), transparent: true, opacity: 0, depthWrite: false, toneMapped: false, fog: false });
    (function () {
      var pos = [], idx = [], len = 0.42, th = 0.04, sgn = [[-1, 1], [1, 1], [1, -1], [-1, -1]];
      function quad(x0, y0, x1, y1) { var b = pos.length / 3; pos.push(x0, y0, 0, x1, y0, 0, x1, y1, 0, x0, y1, 0); idx.push(b, b + 1, b + 2, b, b + 2, b + 3); }
      sgn.forEach(function (s) { /* the corner at (s[0], s[1]) of the opening; two strips run inward from it */
        var x0 = s[0] * FW / 2 - s[0] * th / 2, y0 = (s[1] > 0 ? FH : 0) - s[1] * th / 2;
        quad(Math.min(x0, x0 - s[0] * len), y0 - th / 2, Math.max(x0, x0 - s[0] * len), y0 + th / 2);
        quad(x0 - th / 2, Math.min(y0, y0 - s[1] * len), x0 + th / 2, Math.max(y0, y0 - s[1] * len));
      });
      var g = new T.BufferGeometry(); g.setAttribute("position", new T.Float32BufferAttribute(pos, 3)); g.setIndex(idx);
      var m = new T.Mesh(g, frameMat); frame.add(m);
    })();
    var skinMat = new T.MeshBasicMaterial({ color: COL.ac.clone().multiplyScalar(0.9), transparent: true, opacity: 0, depthWrite: false, blending: T.AdditiveBlending, map: null, toneMapped: false, fog: false });
    var skin = new T.Mesh(new T.PlaneGeometry(FW, FH), skinMat); skin.position.y = FH / 2; frame.add(skin);
    (function () { /* the skin is a soft vertical gradient, brighter at the edges */
      var c = cv(8, 128), x = c.getContext("2d"), g = x.createLinearGradient(0, 0, 0, 128);
      g.addColorStop(0, "rgba(255,255,255,.16)"); g.addColorStop(0.5, "rgba(255,255,255,.05)"); g.addColorStop(1, "rgba(255,255,255,.2)"); x.fillStyle = g; x.fillRect(0, 0, 8, 128);
      skinMat.map = ctex(c); skinMat.needsUpdate = true;
    })();
    var lineMat = new T.MeshBasicMaterial({ color: COL.ac.clone().multiplyScalar(2.2), transparent: true, opacity: 0, depthWrite: false, blending: T.AdditiveBlending, toneMapped: false, fog: false });
    var fline = new T.Mesh(new T.PlaneGeometry(FW + 0.6, 0.05), lineMat); fline.rotation.x = -Math.PI / 2; fline.position.set(0, 0.006, 0); frame.add(fline);
    var scan = new T.Mesh(new T.PlaneGeometry(FW, 0.03), lineMat); scan.position.set(0, 0, 0.01); frame.add(scan);
    var stepLabels = [], stepDots = [];
    function textPlane(text, font, color, padx, h) {
      var c = cv(8, 8), x = c.getContext("2d");
      x.font = font; var w = Math.ceil(x.measureText(text).width) + padx * 2;
      c.width = w; c.height = h; x = c.getContext("2d"); x.font = font; x.textBaseline = "middle"; x.fillStyle = color; x.fillText(text, padx, h / 2 + 1);
      return { tex: ctex(c), w: w, h: h };
    }
    function buildStepLabels() { /* one tag at the top of the opening that names the step being crossed, and a dot for each step */
      var n = (ctx.steps || []).length;
      (ctx.steps || []).forEach(function (title, i) {
        var t = textPlane(("0" + (i + 1)).slice(-2) + "  " + String(title).toUpperCase(), F("mono", 30, 500), "#ffffff", 10, 46), sc = Math.min(0.0030, (FW - 0.1) / t.w);
        var m = new T.Mesh(new T.PlaneGeometry(t.w * sc, t.h * sc), new T.MeshBasicMaterial({ map: t.tex, color: COL.ac.clone().multiplyScalar(2.0), transparent: true, opacity: 0, depthWrite: false, toneMapped: false, fog: false }));
        m.position.set(0, FH - 0.17, 0.012); frame.add(m); stepLabels.push(m);
        var dot = new T.Mesh(new T.CircleGeometry(0.03, 16), new T.MeshBasicMaterial({ color: 0x3a4048, transparent: true, opacity: 0, depthWrite: false, toneMapped: false, fog: false }));
        dot.position.set((i - (n - 1) / 2) * 0.2, FH - 0.4, 0.012); frame.add(dot); stepDots.push(dot);
      });
    }

    /* =====================================================================================================================
       fragments: unlabeled data, drawn in grey, that fly through the frame and come out boxed and tagged in their data colour
       ===================================================================================================================== */
    var frag = [], fragGroup = new T.Group(); scene.add(fragGroup);
    function fragCanvas(type, seed) {
      var W2 = type === "text" ? 192 : type === "image" ? 240 : 256, H2 = type === "text" ? 256 : type === "image" ? 240 : 144, c = cv(W2, H2), x = c.getContext("2d"), r = rng(seed), i;
      x.fillStyle = "#171a20"; rpath(x, 0, 0, W2, H2, 12); x.fill(); x.strokeStyle = "rgba(255,255,255,.22)"; x.lineWidth = 2; rpath(x, 1, 1, W2 - 2, H2 - 2, 11); x.stroke();
      x.fillStyle = "#7d838d"; x.strokeStyle = "#7d838d";
      if (type === "video") {
        x.fillStyle = "#222730"; rpath(x, 10, 10, W2 - 20, H2 - 44, 6); x.fill();
        x.fillStyle = "#3a404b"; x.beginPath(); x.moveTo(W2 / 2 - 22, H2 - 34); x.lineTo(W2 / 2, 52); x.lineTo(W2 / 2 + 22, H2 - 34); x.closePath(); x.fill();
        x.fillStyle = "#59606c"; x.fillRect(10, 68, W2 - 20, 2);
        x.fillStyle = "#7d838d"; x.beginPath(); x.moveTo(W2 / 2 - 9, 46); x.lineTo(W2 / 2 + 11, 58); x.lineTo(W2 / 2 - 9, 70); x.closePath(); x.fill();
        x.fillStyle = "#2c313a"; rpath(x, 10, H2 - 26, W2 - 20, 5, 2.5); x.fill(); x.fillStyle = "#9097a3"; rpath(x, 10, H2 - 26, 70 + r() * 80, 5, 2.5); x.fill();
        for (i = 0; i < 18; i++) { x.fillRect(12 + i * 13.2, H2 - 16, 2, i % 4 ? 4 : 8); }
      } else if (type === "audio") {
        for (i = 0; i < 30; i++) { var hh = 12 + r() * 64 * (0.35 + 0.65 * Math.sin(i / 30 * Math.PI)); x.fillStyle = i < 17 ? "#a1a7b2" : "#6b7280"; rpath(x, 14 + i * 7.6, H2 / 2 - hh / 2, 4, hh, 2); x.fill(); }
        x.fillStyle = "#59606c"; x.fillRect(14, H2 - 22, W2 - 28, 2);
      } else if (type === "text") {
        x.beginPath(); x.arc(28, 30, 11, 0, 6.2832); x.fill();
        for (i = 0; i < 9; i++) { x.fillStyle = i % 4 === 3 ? "#59606c" : "#8d939e"; rpath(x, 18, 58 + i * 20, (W2 - 36) * (i % 4 === 3 ? 0.5 : 0.7 + r() * 0.3), 6, 3); x.fill(); }
      } else {
        var gr = x.createLinearGradient(0, 0, 0, H2); gr.addColorStop(0, "#2e343e"); gr.addColorStop(1, "#171a20"); x.fillStyle = gr; rpath(x, 10, 10, W2 - 20, H2 - 20, 8); x.fill();
        x.fillStyle = "#59606c"; x.beginPath(); x.moveTo(10, H2 - 24); x.lineTo(W2 * 0.36, 90); x.lineTo(W2 * 0.55, H2 - 60); x.lineTo(W2 * 0.7, 110); x.lineTo(W2 - 10, H2 - 24); x.lineTo(W2 - 10, H2 - 10); x.lineTo(10, H2 - 10); x.closePath(); x.fill();
        x.fillStyle = "#9097a3"; x.beginPath(); x.arc(W2 * 0.72, 62, 16, 0, 6.2832); x.fill();
      }
      return { c: c, w: W2, h: H2 };
    }
    var tagCache = {};
    function tagTex(text, col) {
      var key = text + col.getHexString();
      if (tagCache[key]) { return tagCache[key]; }
      var c = cv(8, 8), x = c.getContext("2d"), px = 30, font = F("mono", px, 600), pad = 18;
      x.font = font; var w = Math.ceil(x.measureText(text.toUpperCase()).width) + pad * 2, h = 52;
      c.width = w; c.height = h; x = c.getContext("2d"); x.font = font;
      x.fillStyle = "#" + col.getHexString(T.SRGBColorSpace); rpath(x, 0, 0, w, h, 12); x.fill();
      x.fillStyle = "#" + COL.ink.getHexString(T.SRGBColorSpace); x.textBaseline = "middle"; x.fillText(text.toUpperCase(), pad, h / 2 + 2);
      return (tagCache[key] = { tex: ctex(c), w: w, h: h });
    }
    var boxGeos = {};
    function boxGeo(aspect) { /* four corner marks around a panel of this shape (height 1) */
      var key = aspect.toFixed(3);
      if (boxGeos[key]) { return boxGeos[key]; }
      var w = aspect * 1.12, h = 1.12, th = 0.026, ln = 0.2, pos = [], idx = [];
      function quad(x0, y0, x1, y1) { var b = pos.length / 3; pos.push(x0, y0, 0, x1, y0, 0, x1, y1, 0, x0, y1, 0); idx.push(b, b + 1, b + 2, b, b + 2, b + 3); }
      [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(function (s) {
        var cx = s[0] * w / 2, cy = s[1] * h / 2;
        quad(Math.min(cx, cx - s[0] * ln), cy - th / 2, Math.max(cx, cx - s[0] * ln), cy + th / 2);
        quad(cx - th / 2, Math.min(cy, cy - s[1] * ln), cx + th / 2, Math.max(cy, cy - s[1] * ln));
      });
      var g = new T.BufferGeometry(); g.setAttribute("position", new T.Float32BufferAttribute(pos, 3)); g.setIndex(idx);
      return (boxGeos[key] = g);
    }
    function buildFragments() {
      var types = (ctx.types && ctx.types.length ? ctx.types : [{ id: "video", n: 1 }, { id: "audio", n: 1 }, { id: "text", n: 1 }, { id: "image", n: 1 }]), total = phone ? 16 : 22, wsum = 0, list = [], r = rng(31), i, k;
      types.forEach(function (t) { wsum += Math.max(1, t.n); });
      types.forEach(function (t) { var n = Math.max(2, Math.round(total * Math.max(1, t.n) / wsum)); for (k = 0; k < n; k++) { list.push(t.id); } });
      /* spread the types so neighbours differ */
      for (i = list.length - 1; i > 0; i--) { k = Math.floor(r() * (i + 1)); var tt = list[i]; list[i] = list[k]; list[k] = tt; }
      var counts = {}, aspects = { video: 16 / 9, audio: 16 / 9, text: 0.75, image: 1 };
      list.forEach(function (id, n) {
        counts[id] = (counts[id] || 0) + 1;
        var fc = fragCanvas(id, 100 + n), asp = fc.w / fc.h, size = 0.7 + r() * 0.36, lab = (ctx.labels && ctx.labels[id]) || [], text = lab.length ? lab[(counts[id] - 1) % lab.length] : id, col = TYPE[id] || COL.ac;
        var g = new T.Group(), panelMat = new T.MeshBasicMaterial({ map: ctex(fc.c), transparent: true, depthWrite: false, color: 0x8a8f99, toneMapped: false });
        var panel = new T.Mesh(new T.PlaneGeometry(asp, 1), panelMat); g.add(panel);
        var boxMat = new T.MeshBasicMaterial({ color: col.clone().multiplyScalar(2.4), transparent: true, opacity: 0, depthWrite: false, toneMapped: false, fog: false }), box = new T.Mesh(boxGeo(asp), boxMat); box.position.z = 0.01; g.add(box);
        var tg = tagTex(text, col), tagMat = new T.MeshBasicMaterial({ map: tg.tex, transparent: true, opacity: 0, depthWrite: false, toneMapped: false, fog: false, color: new T.Color(1.4, 1.4, 1.4) }), th = 0.17, tagM = new T.Mesh(new T.PlaneGeometry(th * tg.w / tg.h, th), tagMat);
        tagM.position.set(-asp * 0.56 + th * tg.w / tg.h / 2, 0.56 + th * 0.62, 0.012); g.add(tagM);
        /* where it starts (in the dark room), where it ends (beyond the frame, to the sides), when it goes */
        var S, tries = 0;
        do { S = new T.Vector3((r() - 0.5) * 11, 0.35 + r() * 3.3, -6 + r() * 7.4); tries++; } while (tries < 40 && Math.abs(S.x) < 1.15 && S.z < 1.2 && S.y < 1.9);
        var E = new T.Vector3(1.7 + r() * 5.2, 0.5 + r() * 3.0, ZF + 0.4 + r() * 1.6);
        g.scale.setScalar(size); fragGroup.add(g);
        frag.push({ g: g, panel: panelMat, box: boxMat, tag: tagMat, S: S, E: E, a: 0.2 + r() * 0.42, d: 0.2 + r() * 0.14, ph: r() * 6.28, col: col, asp: asp, size: size });
      });
    }

    /* =====================================================================================================================
       stations (one per project) and the path between them
       ===================================================================================================================== */
    var stations = [], stGroup = new T.Group(); scene.add(stGroup);
    var PW = 2.5, PH = PW * 180 / 320;
    function buildStations() {
      P.forEach(function (e, i) {
        var col = pcol[i], g = new T.Group();
        g.position.set(sx(i), 0, ZS);
        var glowM = new T.Sprite(new T.SpriteMaterial({ map: glow, color: col.clone().multiplyScalar(0.7), transparent: true, opacity: 0.0, depthWrite: false, blending: T.AdditiveBlending, fog: true }));
        glowM.scale.set(5.4, 3.6, 1); glowM.position.set(0, 1.9, -0.4); g.add(glowM);
        var border = new T.Mesh(new T.PlaneGeometry(PW + 0.045, PH + 0.045), new T.MeshBasicMaterial({ color: col.clone().multiplyScalar(1.5), transparent: true, opacity: 0.9, depthWrite: false, toneMapped: false })); border.position.set(0, 1.85, -0.004); g.add(border);
        var panelM = new T.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0, depthWrite: false, toneMapped: false }), panel = new T.Mesh(new T.PlaneGeometry(PW, PH), panelM); panel.position.set(0, 1.85, 0); g.add(panel);
        var base = new T.Mesh(new T.PlaneGeometry(2.2, 0.028), new T.MeshBasicMaterial({ color: col.clone().multiplyScalar(2.2), transparent: true, opacity: 0.7, depthWrite: false, blending: T.AdditiveBlending, toneMapped: false })); base.position.set(0, 0.004, 0); base.rotation.x = -Math.PI / 2; g.add(base);
        var stem = new T.Mesh(new T.PlaneGeometry(0.02, 1.85 - PH / 2), new T.MeshBasicMaterial({ color: col.clone().multiplyScalar(1.8), transparent: true, opacity: 0.5, depthWrite: false, blending: T.AdditiveBlending, toneMapped: false })); stem.position.set(0, (1.85 - PH / 2) / 2, 0); g.add(stem);
        var padM = new T.Mesh(new T.PlaneGeometry(2.3, 2.3), new T.MeshBasicMaterial({ map: pad, color: col.clone().multiplyScalar(1.6), transparent: true, opacity: 0.0, depthWrite: false, blending: T.AdditiveBlending, toneMapped: false, fog: true }));
        padM.rotation.x = -Math.PI / 2; padM.position.set(0, 0.006, ZW - ZS); g.add(padM);
        stGroup.add(g);
        stations.push({ g: g, panel: panelM, border: border, glow: glowM, pad: padM, base: base, stem: stem, ready: false, hl: 0, col: col });
      });
      if (N) { /* a faint guide along the floor where the robot walks */
        var gl = new T.Mesh(new T.PlaneGeometry(XL + 3, 0.03), new T.MeshBasicMaterial({ color: COL.ac.clone().multiplyScalar(1.6), transparent: true, opacity: 0.22, depthWrite: false, blending: T.AdditiveBlending, toneMapped: false }));
        gl.rotation.x = -Math.PI / 2; gl.position.set((XL + 3) / 2 - 1.5, 0.003, ZW); stGroup.add(gl); stations.guide = gl;
      }
    }
    function rasterStation(i) {
      return svgCanvas(ctx.vis(P[i].x, false), 640, 360).then(function (c) {
        var s = stations[i]; if (!s || disposed) { return; }
        if (c) { s.panel.map = ctex(c); } else { var f = cv(64, 36), x = f.getContext("2d"); x.fillStyle = "#0b0d10"; x.fillRect(0, 0, 64, 36); s.panel.map = ctex(f); }
        s.panel.color.copy(new T.Color(1, 1, 1).lerp(s.col, 0.3)).multiplyScalar(1.12); s.panel.needsUpdate = true; s.ready = true;
      });
    }

    /* =====================================================================================================================
       archive: close-ups, certification names and the three big figures, floating back into the fog
       ===================================================================================================================== */
    var cards = [], cardGroup = new T.Group(); scene.add(cardGroup);
    function wrapLines(x, text, maxW) {
      var words = String(text).split(/\s+/), lines = [], cur = "", i;
      for (i = 0; i < words.length; i++) { var t = cur ? cur + " " + words[i] : words[i]; if (x.measureText(t).width > maxW && cur) { lines.push(cur); cur = words[i]; } else { cur = t; } }
      if (cur) { lines.push(cur); }
      return lines;
    }
    function addCard(c, w, h, opt) {
      var m = new T.MeshBasicMaterial({ map: ctex(c), transparent: true, opacity: 0, depthWrite: false, toneMapped: false }), mesh = new T.Mesh(new T.PlaneGeometry(w, h), m);
      mesh.visible = false; cardGroup.add(mesh);
      var o = { m: m, mesh: mesh, w: w, h: h, kind: opt.kind, i: opt.i, big: !!opt.big, ph: opt.ph || 0, pos: opt.pos, yaw: opt.yaw || 0, hl: 0, base: opt.base || 1 };
      cards.push(o); return o;
    }
    var cardRnd = rng(53), cardJobs = [];
    /* Cards are placed as they will look on screen in the middle of the archive. A few are near and prominent, each in its own cell on the
       side right of the words and clear of the robot (the three big figures, one close-up per project, one certification); the rest are
       smaller, farther and fade into the fog behind them. Every position is turned back into a place in the room. */
    function layoutCards(items) {
      var g0 = 4.65, k0 = [], ref = new T.PerspectiveCamera(), asp = W / H, out = [], placed = [], hn = 0, i, j, it, d, w, h, visH, visW, u, v, tries, best, bo, o, fwd = new T.Vector3(), dir = new T.Vector3();
      camTr(g0, k0);
      var rdk = phone ? dkTr(g0, [0])[0] : 1;
      ref.fov = k0[6] + (phone ? 6 : 0); ref.aspect = asp; ref.position.set(XL + k0[3] + (k0[0] - k0[3]) * rdk, k0[4] + (k0[1] - k0[4]) * rdk, k0[5] + (k0[2] - k0[5]) * rdk); ref.lookAt(XL + k0[3], k0[4], k0[5]); ref.updateMatrixWorld(); ref.updateProjectionMatrix();
      ref.getWorldDirection(fwd);
      var gz = ZW - 1 - 3.5 * sm(seg(g0, 4.2, 5.3)), shift = phone ? 0 : 0.18;
      var cells = phone ? [[-0.56, 0.12], [0.56, 0.12], [-0.56, -0.26], [0.56, -0.26], [-0.56, -0.62], [0.56, -0.62], [0.0, 0.14]] :
        [[0.25, 0.22], [0.55, 0.22], [0.85, 0.22], [0.25, 0.66], [0.55, 0.66], [0.85, 0.66], [0.55, -0.36], [0.85, -0.36], [0.55, -0.78], [0.85, -0.78]];
      function hal(n, b) { var f = 1, r = 0; while (n > 0) { f /= b; r += f * (n % b); n = Math.floor(n / b); } return r; }
      function size(it, ndcW, dpt) { visH = 2 * dpt * Math.tan(ref.fov * Math.PI / 360); visW = visH * asp; w = ndcW * visW; h = w / it.asp; return { w: w, sx: 2 * w / visW, sy: 2 * h / visH }; }
      function toWorld(u, v, dpt, wd) {
        dir.set(u - shift, v, 0.5).unproject(ref).sub(ref.position).normalize();
        var dd = dpt / Math.max(0.2, dir.dot(fwd));
        return { pos: new T.Vector3(ref.position.x + dir.x * dd - XL, ref.position.y + dir.y * dd, ref.position.z + dir.z * dd - gz), w: wd };
      }
      var near = items.filter(function (it) { return it.near && it.cell < cells.length; }), far = items.filter(function (it) { return !(it.near && it.cell < cells.length); }), ci = 0;
      near.forEach(function (it, n) {
        var c = cells[Math.min(cells.length - 1, it.big ? [0, 1, 2][it.i % 3] : n + (n >= 0 ? 0 : 0))], dp = 7.5 + (n % 4) * 0.7, z = size(it, it.big ? (phone ? 0.3 : 0.14) : (phone ? 0.25 : 0.11), dp);
        c = cells[it.cell % cells.length];
        var jit = (cardRnd() - 0.5) * 0.05, r = toWorld(c[0] + jit, c[1] + (cardRnd() - 0.5) * 0.05, dp, z.w);
        placed.push({ u: c[0], v: c[1], sx: z.sx, sy: z.sy }); out[items.indexOf(it)] = r;
      });
      far.forEach(function (it, n) {
        var q = (n * 0.6180339) % 1, dp = lerp(15, 27, q), ndcW = lerp(phone ? 0.17 : 0.11, phone ? 0.12 : 0.08, q), z = size(it, ndcW, dp);
        best = null; bo = 1e9;
        for (tries = 0; tries < 80; tries++) {
          hn++; u = (phone ? -0.95 : 0.08) + hal(hn, 2) * (phone ? 1.9 : 0.86); v = -0.9 + hal(hn, 3) * 1.85;
          if (u - z.sx / 2 < (phone ? -1.02 : 0.12) || u + z.sx / 2 > (phone ? 1.03 : 0.97) || v + z.sy / 2 > (phone ? 0.2 : 0.84) || v - z.sy / 2 < -1.0) { continue; }
          if (!phone && u + z.sx / 2 > 0.72 && v + z.sy / 2 > -0.2 && v - z.sy / 2 < 0.06) { continue; } /* where the chapter rail names the scene */
          if (u - z.sx / 2 < 0.4 && v - z.sy / 2 < (phone ? -0.1 : 0.0) && u + z.sx / 2 > (phone ? -0.42 : -0.04)) { continue; }
          o = 0;
          for (j = 0; j < placed.length; j++) {
            var dx = Math.abs(u - placed[j].u) - (z.sx + placed[j].sx) / 2 * 0.9, dy = Math.abs(v - placed[j].v) - (z.sy + placed[j].sy) / 2 * 0.9;
            if (dx < 0 && dy < 0) { o += Math.min(-dx, -dy) * (placed[j].far ? 4 : 0.6); }
          }
          if (o < bo) { bo = o; best = { u: u, v: v }; }
          if (o === 0) { break; }
        }
        if (!best || (bo > 0 && !it.first)) { out[items.indexOf(it)] = null; return; } /* no free place: this one is left out (every project keeps its first close-up) */
        placed.push({ u: best.u, v: best.v, sx: z.sx, sy: z.sy, far: true });
        out[items.indexOf(it)] = toWorld(best.u, best.v, dp, z.w);
      });
      return out;
    }
    function buildCards() {
      var big = (ctx.facts || []).slice(0, 3), items = [];
      P.forEach(function (e, i) {
        var info = (ctx.info && ctx.info[i]) || { shots: [] };
        info.shots.forEach(function (s) {
          var asp = s.crop[2] / s.crop[3], Hi = Math.round(480 / asp);
          var first = items.filter(function (z) { return z.kind === "cards" && z.i === i; }).length === 0;
          items.push({ kind: "cards", i: i, e: e, s: s, Hi: Hi, asp: 480 / (Hi + 58), near: first, first: first });
        });
      });
      (ctx.certs || []).forEach(function (title, i) { items.push({ kind: "certs", i: i, title: title, asp: 480 / 270, near: i === 0, first: i === 0 }); });
      big.forEach(function (f, i) { items.push({ kind: "figure", i: i, f: f, big: true, near: true, asp: 640 / 420 }); });
      var cn = 3; /* cells 0 to 2 are for the figures; the other prominent cards take the next ones in turn */
      items.forEach(function (it) { if (it.near) { it.cell = it.big ? it.i : cn++; } });
      var lay = layoutCards(items);
      items.forEach(function (it, n) {
        if (!lay[n]) { return; }
        var pos = lay[n].pos, sz = lay[n].w, yaw = -pos.x * 0.03 + (cardRnd() - 0.5) * 0.26, ph = cardRnd() * 6, Wc = 480, o, c, x;
        if (it.kind === "cards") {
          var Hc = it.Hi + 58, Hi = it.Hi, s = it.s, e = it.e, i = it.i;
          o = addCard(cv(Wc, Hc), sz, sz * Hc / Wc, { kind: "cards", i: i, pos: pos, yaw: yaw, ph: ph });
          c = o.m.map.image; x = c.getContext("2d");
          x.fillStyle = "#0f1115"; rpath(x, 0, 0, Wc, Hc, 16); x.fill(); x.strokeStyle = "rgba(255,255,255,.2)"; x.lineWidth = 2; rpath(x, 1, 1, Wc - 2, Hc - 2, 15); x.stroke();
          x.fillStyle = css(pcol[i]); x.beginPath(); x.arc(24, Hi + 36, 6, 0, 6.2832); x.fill();
          x.font = F("mono", 20, 500); x.fillStyle = "#aeaca3"; x.textBaseline = "middle"; x.fillText(String(s.name || "").toUpperCase().slice(0, 30), 42, Hi + 36);
          o.m.map.needsUpdate = true;
          cardJobs.push(function () {
            return svgCanvas(ctx.cropSvg(e.x, s.crop, ""), Wc - 20, Hi - 10).then(function (img) {
              if (disposed) { return; }
              x.save(); rpath(x, 10, 10, Wc - 20, Hi - 10, 10); x.clip();
              if (img) { x.drawImage(img, 10, 10); } else { x.fillStyle = "#0b0d10"; x.fillRect(10, 10, Wc - 20, Hi - 10); }
              x.restore(); o.m.map.needsUpdate = true; o.ready = true;
            });
          });
        } else if (it.kind === "certs") {
          var Hq = 270; c = cv(Wc, Hq); x = c.getContext("2d");
          x.fillStyle = "#0f1115"; rpath(x, 0, 0, Wc, Hq, 18); x.fill(); x.strokeStyle = "rgba(255,255,255,.2)"; x.lineWidth = 2; rpath(x, 1, 1, Wc - 2, Hq - 2, 17); x.stroke();
          x.fillStyle = css(COL.ac); x.beginPath(); x.arc(34, 38, 6, 0, 6.2832); x.fill();
          x.font = F("mono", 20, 500); x.fillStyle = "#aeaca3"; x.textBaseline = "middle"; x.fillText(String(ctx.certLabel || "").toUpperCase(), 52, 38);
          x.font = F("serif", 44, 400); x.fillStyle = "#f2efe7"; x.textBaseline = "alphabetic";
          wrapLines(x, it.title, Wc - 70).slice(0, 4).forEach(function (l, k) { x.fillText(l, 34, 112 + k * 50); });
          o = addCard(c, sz, sz * Hq / Wc, { kind: "certs", i: it.i, pos: pos, yaw: yaw, ph: ph }); o.ready = true;
        } else {
          var Wb = 640, Hb = 420; c = cv(Wb, Hb); x = c.getContext("2d");
          x.textBaseline = "alphabetic"; x.font = F("serif", 210, 400); x.fillStyle = "#f2efe7"; x.fillText(String(it.f.v), 10, 230);
          x.fillStyle = css(COL.ac); x.fillRect(14, 262, 70, 3);
          x.font = F("mono", 26, 500); x.fillStyle = "#aeaca3"; wrapLines(x, String(it.f.l).toUpperCase(), Wb - 40).slice(0, 3).forEach(function (l, k) { x.fillText(l, 14, 314 + k * 38); });
          o = addCard(c, sz, sz * Hb / Wb, { kind: "figure", i: it.i, pos: pos, yaw: yaw * 0.5, ph: ph, big: true }); o.ready = true;
        }
      });
    }

    /* =====================================================================================================================
       the contact scene: soft rings spreading over the floor from the robot
       ===================================================================================================================== */
    var rings = [];
    (function () {
      for (var i = 0; i < 3; i++) {
        var m = new T.Mesh(new T.PlaneGeometry(1, 1), new T.MeshBasicMaterial({ map: ring, color: COL.ac.clone().multiplyScalar(2), transparent: true, opacity: 0, depthWrite: false, blending: T.AdditiveBlending, toneMapped: false, fog: false }));
        m.rotation.x = -Math.PI / 2; m.position.y = 0.01; m.visible = false; scene.add(m); rings.push(m);
      }
    })();

    /* =====================================================================================================================
       state by g
       ===================================================================================================================== */
    var cam = [0, 0, 0, 0, 0, 0, 0], env = [0, 0, 0, 0, 0, 0, 0, 0], sh = [0, 0], sh2 = [0], PP = { x: 0, z: 0, yaw: 0 }, pv = new T.Vector3(), tv = new T.Vector3();
    var sCam = null, ptr = { x: 0, y: 0, sx: 0, sy: 0 }, S0 = { sit: 0, x: 0, z: 0, yaw: 0, phase: 0, walk: 0, lean: 0, headYaw: 0, headPitch: 0, headRoll: 0, wave: 0, waveT: 0, eye: new T.Color(), eyeK: 3, eyeA: 1, tip: new T.Color(), tipK: 2, icon: 0, check: 0, pips: [], fixed: false };
    var white = COL.tx.clone().lerp(new T.Color(1, 1, 1), 0.5), cA = new T.Color(), cB = new T.Color();
    var hlKind = null, hlI = -1, curG = 0;

    function applyState(g, t, dt, still) {
      var i, s = S0, q, ej, j, eyeMix, stH, icA, chkA, lit, n = robot.npips;
      pathAt(g, PP);
      s.x = PP.x; s.z = PP.z; s.yaw = PP.yaw; s.fixed = !!still;
      var d = tbAt(tbD, g), sp = tbAt(tbS, g);
      s.phase = d * 2 * Math.PI / 0.62; s.walk = c01(sp / 1.1); if (g > 5.2) { s.walk = 0; }
      s.sit = 1 - sm(seg(g, 1.0, 1.28));
      /* looking around while standing up, up at the frame, up at the archive, and where the pointer is in the first scene */
      var lk = band(g, 1.28, 1.36, 1.56, 1.66), w0 = 1 - sm(seg(g, 0.78, 1.05));
      s.headYaw = Math.sin(seg(g, 1.28, 1.66) * 6.2832) * 0.8 * lk + ptr.sx * 0.55 * w0 + (g > 1.66 && g < 2 ? 0 : 0);
      s.headPitch = -0.4 * band(g, 2.38, 2.46, 2.56, 2.64) - 0.34 * band(g, 4.2, 4.5, 4.95, 5.2) - ptr.sy * 0.28 * w0 + 0.05 * lk;
      s.headRoll = Math.sin(seg(g, 1.28, 1.66) * 6.2832 + 0.6) * 0.05 * lk;
      s.lean = -0.07 * band(g, 1.6, 1.7, 1.86, 1.94);
      s.wave = sm(seg(g, 5.26, 5.44)); s.waveT = t;
      /* eyes: white, then mint through the frame */
      eyeMix = g < 2 ? 0 : g >= 3 ? 1 : sm(seg(crossAt(g), 0.4, 0.62));
      s.eye.copy(white).lerp(COL.ac, eyeMix); s.eyeK = lerp(2.6, 3.4, eyeMix); s.eyeA = lerp(0.8, 1, eyeMix);
      /* the work scene: chest icon and antenna take the data colour of the project the robot is at */
      j = g >= 3 && g < 4 ? ctx.wkJ(g - 3) : N - 1; j = Math.max(0, Math.min(N - 1, j));
      icA = N && iconTex[ptype[j]] ? sm(seg(g, 3.02, 3.14)) * (1 - sm(seg(g, 3.94, 4.06))) : 0;
      chkA = checkTex ? sm(seg(eyeMix, 0.75, 1)) * (1 - icA) : 0;
      s.icon = icA; s.check = chkA;
      var tcol = N && icA > 0.01 ? pcol[j] : COL.ac;
      s.tip.copy(COL.tx).multiplyScalar(0.55).lerp(COL.ac, eyeMix).lerp(tcol, icA); s.tipK = lerp(1.6, 2.6, eyeMix);
      if (N && icA > 0.01 && iconTex[ptype[j]] && robot.iconMat.map !== iconTex[ptype[j]]) { robot.setIcon(iconTex[ptype[j]], pcol[j]); } else if (N && icA > 0.01) { robot.iconMat.color.copy(pcol[j]).multiplyScalar(2.2); }
      lit = g < 2 ? 0 : g >= 3 ? n : crossAt(g) * n;
      for (i = 0; i < n; i++) { s.pips[i] = sm(seg(lit - i, 0, 0.6)); }
      robot.update(s, t);

      /* camera by g: relative to the robot's x, then pushed for phones and shifted so the robot is not under the words */
      camTr(g, cam); shTr(g, sh);
      var lx = PP.x, rx = lx;
      var px = rx + cam[0], py = cam[1], pz = cam[2], tx = rx + cam[3], ty = cam[4], tz = cam[5], fov = cam[6], dk = phone ? dkTr(g, sh2)[0] : 1;
      px = tx + (px - tx) * dk; py = ty + (py - ty) * dk; pz = tz + (pz - tz) * dk; fov += phone ? 6 : 0;
      var shx = phone ? 0 : sh[0], shy = phone ? shyTr(g, sh2)[0] : sh[1];
      if (!coarse && !still) { px += ptr.sx * 0.26; py += ptr.sy * 0.1; }
      if (!sCam) { sCam = [px, py, pz, tx, ty, tz, fov, shx, shy]; }
      else {
        var f = still ? 1 : 1 - Math.exp(-dt / 0.12);
        sCam[0] += (px - sCam[0]) * f; sCam[1] += (py - sCam[1]) * f; sCam[2] += (pz - sCam[2]) * f; sCam[3] += (tx - sCam[3]) * f; sCam[4] += (ty - sCam[4]) * f; sCam[5] += (tz - sCam[5]) * f;
        sCam[6] += (fov - sCam[6]) * f; sCam[7] += (shx - sCam[7]) * f; sCam[8] += (shy - sCam[8]) * f;
      }
      camera.position.set(sCam[0], sCam[1], sCam[2]); camera.lookAt(sCam[3], sCam[4], sCam[5]);
      camera.fov = sCam[6]; camera.aspect = W / H;
      camera.setViewOffset(W, H, -sCam[7] * W, -sCam[8] * H, W, H);
      camera.updateProjectionMatrix();

      /* lights, fog, haze */
      envTr(g, env);
      scene.fog.density = env[0];
      key.intensity = env[1]; key.position.set(PP.x - 2.7, 5.1, PP.z + 3.6); key.target.position.set(PP.x, 0.45, PP.z); key.target.updateMatrixWorld();
      rimA.intensity = env[2] * 0.55; rimA.position.set(PP.x - 3, 3.4, PP.z - 4.2); rimA.target.position.set(PP.x, 0.7, PP.z);
      rimB.color.copy(new T.Color(0xbcd0ff)).lerp(COL.ac, env[3]); rimB.intensity = env[2] * 0.9; rimB.position.set(PP.x + 3.2, 2.6, PP.z - 4); rimB.target.position.set(PP.x, 0.7, PP.z);
      portalL.intensity = env[4] * (0.4 + 0.6 * band(g, 2.0, 2.4, 2.9, 3.2)); portalL.position.set(0, 1.4, ZF + 0.5);
      amb.intensity = env[5] * 0.5;
      mOut.uniforms.uBloom.value = Q.bloom ? env[6] : 0;
      var hz = env[7];
      shafts.forEach(function (sp2, k) {
        var o = sp2.userData.o, w2 = Math.sin(t * 0.4 + k * 2) * 0.1 + 0.9;
        sp2.position.set(PP.x + o[0] * 1.2 + (k - 1) * 0.5, o[1] + 0.8, PP.z + o[2] - 0.6);
        sp2.material.opacity = o[6] * hz * w2 * (1 - 0.6 * sm(seg(g, 2.0, 3.0)) * (1 - sm(seg(g, 5, 5.6))));
        sp2.material.color.copy(new T.Color(0xcfe0ff)).lerp(COL.ac, env[3] * 0.6);
      });
      motes.position.set(PP.x, 0, PP.z - 0.5); motes.rotation.y = t * 0.012; motes.material.opacity = 0.42 + 0.2 * sm(seg(g, 1, 1.6));

      /* the frame */
      var fa = band(g, 1.85, 2.2, 3.0, 3.25), cr = crossAt(g), pulse = g >= 2 && g < 3 ? Math.exp(-Math.pow((cr - 0.45) / 0.22, 2)) : 0;
      frame.visible = fa > 0.002; frameMat.opacity = fa * (0.8 + 0.2 * Math.sin(t * 2.2)) ; skinMat.opacity = fa * (0.08 + 0.3 * pulse); lineMat.opacity = fa * (0.5 + 0.5 * pulse);
      scan.position.y = lerp(0.05, FH - 0.05, c01(cr * 1.1)); scan.material.opacity = lineMat.opacity; scan.visible = g >= 2 && g < 3;
      stepLabels.forEach(function (l, k) { /* the tag of the step being crossed shows, the rest wait */
        var inn = sm(seg(lit - k, 0.02, 0.4)), out = k < stepLabels.length - 1 ? 1 - sm(seg(lit - k, 0.92, 1.2)) : 1;
        l.material.opacity = fa * inn * out;
      });
      stepDots.forEach(function (d, k) {
        var u = sm(seg(lit - k, 0, 0.5)); d.material.opacity = fa * (0.5 + 0.5 * u);
        d.material.color.copy(new T.Color(0x3a4048)).lerp(COL.ac.clone().multiplyScalar(2.4), u); d.scale.setScalar(1 + 0.5 * u);
      });

      /* fragments */
      var fvis = g < 3.3, q2 = g - 2, fade = 1 - sm(seg(g, 2.82, 3.14));
      fragGroup.visible = fvis;
      if (fvis) {
        var base = 0.1 + 0.9 * sm(seg(g, 0.9, 1.6));
        for (i = 0; i < frag.length; i++) {
          var fr = frag[i], u = g < 2 ? 0 : c01((q2 - fr.a) / fr.d), us = sm(u), bx, by, bz;
          var om = 1 - us;
          /* from the room, through the opening of the frame, out to the side */
          bx = om * om * fr.S.x + 2 * om * us * (fr.S.x * 0.1) + us * us * fr.E.x; by = om * om * fr.S.y + 2 * om * us * 1.2 + us * us * fr.E.y; bz = om * om * fr.S.z + 2 * om * us * ZF + us * us * fr.E.z;
          fr.g.position.set(bx, by + Math.sin(t * 0.55 + fr.ph) * 0.07 * (1 - us), bz);
          fr.g.rotation.y = lerp(Math.sin(t * 0.2 + fr.ph) * 0.35 + (fr.S.x > 0 ? -0.5 : 0.5), 0, us); fr.g.rotation.z = lerp(Math.sin(t * 0.17 + fr.ph) * 0.12, 0, us);
          var lab = sm(seg(bz, ZF - 0.15, ZF + 0.7)) * (g >= 2 ? 1 : 0);
          fr.panel.color.copy(new T.Color(0x9aa0aa)).multiplyScalar(0.8 + 0.3 * lab).lerp(fr.col, 0.55 * lab).multiplyScalar(1 + lab * 0.5);
          fr.panel.opacity = base * fade; fr.box.opacity = lab * fade; fr.tag.opacity = lab * fade;
          fr.g.scale.setScalar(fr.size * lerp(1, 0.78, us)); fr.g.visible = fr.panel.opacity > 0.01;
        }
      }

      /* stations */
      var sv = g > 2.6 && g < 5.1, hasHl = hlKind === "station";
      stGroup.visible = sv;
      if (sv) {
        var act = g >= 3 && g < 4 ? ctx.wkJ(g - 3) : -1, arr = band(g, 2.7, 3.2, 3.98, 4.22);
        for (i = 0; i < stations.length; i++) {
          var s2 = stations[i], here = i === act ? 1 : 0, ap = N ? sm(seg(Math.abs(PP.x - sx(i)), 5.4, 2.4)) : 0, hl = s2.hl;
          var o2 = arr * (s2.ready ? 1 : 0) * (0.05 + 0.95 * ap) * (hasHl ? (0.5 + 0.5 * hl) : 1);
          s2.panel.opacity = o2; s2.border.material.opacity = 0.35 * o2 + 0.65 * o2 * Math.max(here, hl);
          s2.glow.material.opacity = (0.14 + 0.2 * here + 0.3 * hl) * arr * ap; s2.base.material.opacity = 0.7 * o2; s2.stem.material.opacity = 0.4 * o2; s2.pad.material.opacity = arr * (0.25 + 0.7 * here + 0.4 * hl) * ap;
          s2.g.scale.setScalar(1 + 0.04 * hl); s2.g.children[2].position.y = 1.85 + Math.sin(t * 0.8 + i) * 0.03 * (still ? 0 : 1); s2.g.children[1].position.y = s2.g.children[2].position.y;
        }
        if (stations.guide) { stations.guide.material.opacity = 0.2 * arr; }
      }

      /* archive cards */
      var cv2 = g > 3.7 && g < 5.9, ca = sm(seg(g, 3.9, 4.45)) * (1 - sm(phone ? seg(g, 4.8, 5.1) : seg(g, 5.0, 5.45)));
      cardGroup.visible = cv2;
      if (cv2) {
        cardGroup.position.set(XL, 0, ZW - 1 - 3.5 * sm(seg(g, 4.2, 5.3)));
        var anyHl = hlKind === "cards" || hlKind === "certs";
        for (i = 0; i < cards.length; i++) {
          var c2 = cards[i], on = (hlKind === c2.kind && hlI === c2.i) ? 1 : 0;
          c2.hl += (on - c2.hl) * (still ? 1 : Math.min(1, dt * 8));
          var oo = ca * (c2.ready || c2.kind !== "cards" ? 1 : 0) * (anyHl ? 0.4 + 0.6 * c2.hl : 1) * c2.base;
          c2.m.opacity = oo; c2.mesh.visible = oo > 0.01;
          if (c2.mesh.visible) {
            c2.mesh.position.set(c2.pos.x, c2.pos.y + Math.sin(t * 0.5 + c2.ph) * 0.09 * (still ? 0 : 1), c2.pos.z);
            c2.mesh.rotation.y = c2.yaw + Math.sin(t * 0.23 + c2.ph) * 0.06 * (still ? 0 : 1); c2.mesh.scale.setScalar(1 + 0.07 * c2.hl);
            c2.m.color.setScalar(1 + 0.35 * c2.hl);
          }
        }
      }

      /* the end: rings spreading from the robot */
      var rv = g > 5.1;
      rings.forEach(function (m, k) {
        m.visible = rv;
        if (!rv) { return; }
        var ph = still ? 0.3 + k * 0.3 : ((t * 0.32 + k / 3) % 1), a = sm(seg(g, 5.15, 5.5));
        m.position.x = PP.x; m.position.z = PP.z; m.scale.setScalar(0.5 + ph * 3.6); m.material.opacity = a * (1 - ph) * (1 - ph) * 0.5;
      });
      for (i = 0; i < stations.length; i++) { stations[i].hl += ((hlKind === "station" && hlI === i ? 1 : 0) - stations[i].hl) * (still ? 1 : Math.min(1, dt * 8)); }
      for (i = 0; i < frag.length; i++) { frag[i].hl = 0; }
    }

    function drawFrame() {
      if (Q.shadow !== renderer.shadowMap.enabled) { renderer.shadowMap.enabled = Q.shadow; scene.traverse(function (o) { if (o.material) { o.material.needsUpdate = true; } }); }
      key.castShadow = Q.shadow;
      renderer.setRenderTarget(rtMain);
      renderer.render(scene, camera);
      var bloomOn = Q.bloom && mOut.uniforms.uBloom.value > 0.001;
      if (bloomOn) {
        mBright.uniforms.tMain.value = rtMain.texture; pass(mBright, rtA);
        mBlur.uniforms.tMap.value = rtA.texture; mBlur.uniforms.uDir.value.set(1 / rtA.width, 0); pass(mBlur, rtB);
        mBlur.uniforms.tMap.value = rtB.texture; mBlur.uniforms.uDir.value.set(0, 1 / rtA.height); pass(mBlur, rtA);
        mBlur.uniforms.tMap.value = rtA.texture; mBlur.uniforms.uDir.value.set(2.4 / rtA.width, 0); pass(mBlur, rtB);
        mBlur.uniforms.tMap.value = rtB.texture; mBlur.uniforms.uDir.value.set(0, 2.4 / rtA.height); pass(mBlur, rtA);
      }
      mOut.uniforms.tMain.value = rtMain.texture; mOut.uniforms.tBloom.value = bloomOn ? rtA.texture : rtMain.texture;
      pass(mOut, null);
    }

    /* =====================================================================================================================
       the loop (full motion) and the stills (reduced motion)
       ===================================================================================================================== */
    var raf = 0, lastT = 0, t0 = performance.now(), running = false, onScreen = true, frames = 0, acc = 0, winStart = 0, warm = 0, firstDone = false, hold = 0;
    function frameLoop(now) {
      raf = requestAnimationFrame(frameLoop);
      var dt = Math.min(0.1, Math.max(0.001, (now - lastT) / 1000)); lastT = now;
      if (!running) { return; }
      ptr.sx += (ptr.x - ptr.sx) * Math.min(1, dt * 4); ptr.sy += (ptr.y - ptr.sy) * Math.min(1, dt * 4);
      curG = ctx.g();
      applyState(curG, (now - t0) / 1000, dt, false);
      try { drawFrame(); } catch (e) { if (window.console) { console.warn("story frame:", e); } stop(); ctx.fail(); return; }
      if (!firstDone) { firstDone = true; stage.parentNode && stage.parentNode.classList.add("is-live"); ctx.ready(); }
      /* if frames run long, give up the nicest things first: bloom, then shadows, then resolution */
      if (warm > 0) { warm -= dt; winStart = now; acc = 0; frames = 0; return; }
      acc += dt * 1000; frames++;
      if (now - winStart > 2000) {
        if (acc / frames > 22) {
          if (Q.bloom) { Q.bloom = false; } else if (Q.shadow) { Q.shadow = false; } else if (Q.scale > 0.7) { Q.scale = Math.max(0.7, Q.scale - 0.15); layout(); }
        }
        winStart = now; acc = 0; frames = 0;
      }
    }
    function go() { if (reduce || disposed || running || !onScreen || doc.hidden) { return; } running = true; lastT = performance.now(); warm = 0.8; winStart = lastT; acc = 0; frames = 0; if (!raf) { raf = requestAnimationFrame(frameLoop); } }
    function stop() { running = false; if (raf) { cancelAnimationFrame(raf); raf = 0; } }
    var io = "IntersectionObserver" in window ? new IntersectionObserver(function (en) { onScreen = en[0].isIntersecting; if (onScreen) { go(); } else { stop(); } }, { rootMargin: "0px" }) : null;
    if (io) { io.observe(st); }
    function onVis() { if (doc.hidden) { stop(); } else { go(); } }
    doc.addEventListener("visibilitychange", onVis);
    function onMove(e) { if (e.pointerType === "mouse" || e.pointerType === "pen") { ptr.x = (e.clientX / (window.innerWidth || 1)) * 2 - 1; ptr.y = -((e.clientY / (window.innerHeight || 1)) * 2 - 1); } }
    if (!coarse && !reduce) { window.addEventListener("pointermove", onMove, { passive: true }); }
    var rt = 0;
    function onResize() { clearTimeout(rt); rt = setTimeout(function () { if (disposed) { return; } layout(); if (still) { renderStills(); } else if (!running) { applyState(ctx.g(), 1, 0.1, false); drawFrame(); } }, 120); }
    window.addEventListener("resize", onResize);

    /* reduced motion: one still frame for each scene, drawn once; the page cross-fades them as it scrolls */
    var STILLG = [0.5, 1.55, 2.64, 0, 4.55, 5.5];
    function stillG(k) { return k === 3 ? 3 + WKE + (0.5 / Math.max(N, 1)) * (1 - WKE) : STILLG[k]; } /* the work scene: the first project, standing at its station */
    var stills = [];
    function renderStills() {
      var i, c, x;
      for (i = 0; i < 6; i++) {
        sCam = null; hlKind = null;
        applyState(stillG(i), 2.0, 0.1, true); applyState(stillG(i), 2.0, 0.1, true);
        drawFrame();
        c = stills[i]; c.width = canvas.width; c.height = canvas.height; x = c.getContext("2d"); x.drawImage(canvas, 0, 0);
      }
    }
    function fadeStills() {
      var g = ctx.g(), i, d, w;
      for (i = 0; i < 6; i++) {
        d = Math.abs(g - (i + 0.5));
        if ((i === 0 && g < 0.5) || (i === 5 && g > 5.5)) { d = 0; } /* the first and the last stay on until the page ends */
        w = 1 - sm(seg(d, 0.25, 0.75)); stills[i].style.opacity = w.toFixed(3);
      }
    }
    if (reduce) {
      var holder = doc.createElement("div");
      holder.className = "st-stage st-stills"; holder.setAttribute("aria-hidden", "true");
      for (var si = 0; si < 6; si++) { var sc = doc.createElement("canvas"); holder.appendChild(sc); stills.push(sc); }
      st.insertBefore(holder, canvas); stage = holder; still = true;
      canvas.style.display = "none";
      /* the page updates the timeline in its own animation frame: read it in the frame after, so a still never lags a step behind */
      var fadeQ = 0;
      window.addEventListener("scroll", function () {
        if (disposed || fadeQ) { return; }
        fadeQ = requestAnimationFrame(function () { fadeQ = requestAnimationFrame(function () { fadeQ = 0; if (!disposed) { fadeStills(); } }); });
      }, { passive: true });
    }

    /* =====================================================================================================================
       build: the first scene at once, the rest in idle time
       ===================================================================================================================== */
    layout();
    buildStepLabels(); buildFragments(); buildStations(); buildCards();
    var jobs = [function () { return buildIcons(); }];
    P.forEach(function (e, i) { jobs.push(function () { return rasterStation(i); }); });
    cardJobs.forEach(function (f) { jobs.push(f); });
    function runJobs() {
      if (reduce) {
        return Promise.all(jobs.map(function (j) { return j(); })).catch(function () {});
      }
      var k = 0;
      (function next() {
        if (disposed || k >= jobs.length) { return; }
        idle(function () { if (disposed) { return; } var p; try { p = jobs[k++](); } catch (e) { p = null; } if (p && p.then) { p.then(next, next); } else { next(); } });
      })();
      return Promise.resolve();
    }
    if (reduce) {
      runJobs().then(function () {
        if (disposed) { return; }
        try { renderStills(); fadeStills(); stage.classList.add("is-live"); stage.parentNode && stage.parentNode.classList.add("is-live"); ctx.ready(); } catch (e) { ctx.fail(); }
      });
    } else {
      applyState(ctx.g(), 1, 0.1, false);
      try { drawFrame(); } catch (e) { throw e; }
      runJobs();
      go();
    }

    /* =====================================================================================================================
       the page's handle on the 3D
       ===================================================================================================================== */
    function highlight(kind, i) {
      hlKind = kind || null; hlI = kind ? +i : -1;
      if (still) { /* stills do not change; nothing to light */ return; }
    }
    function destroy() {
      if (disposed) { return; }
      disposed = true; stop();
      doc.removeEventListener("visibilitychange", onVis); window.removeEventListener("resize", onResize); window.removeEventListener("pointermove", onMove);
      if (io) { io.disconnect(); }
      try {
        scene.traverse(function (o) { if (o.geometry) { o.geometry.dispose(); } if (o.material) { (Array.isArray(o.material) ? o.material : [o.material]).forEach(function (m) { if (m.map) { m.map.dispose(); } m.dispose(); }); } });
        made.forEach(function (t) { if (t.dispose) { t.dispose(); } });
        [rtMain, rtA, rtB].forEach(function (r) { r.dispose(); });
        mBright.dispose(); mBlur.dispose(); mOut.dispose(); fsGeo.dispose();
        renderer.dispose();
        if (renderer.forceContextLoss) { renderer.forceContextLoss(); }
      } catch (e) {}
      if (stage.parentNode) { stage.parentNode.removeChild(stage); }
      if (canvas.parentNode) { canvas.parentNode.removeChild(canvas); }
      if (scratch && scratch.parentNode) { scratch.parentNode.removeChild(scratch); }
    }
    return { highlight: highlight, destroy: destroy };
  }

  window.SanjidStory = { mount: mount };
})();
