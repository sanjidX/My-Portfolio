/* AI data factory: the 3D scene of the home page section "AI is only as good as its data" (#factory).
   js/main.js loads this file when the section comes near, builds every control around the scene and passes in the words
   (js/content.js, block "factory"), the cards (projects with a "factory" entry), the colours and the fonts of css/style.css.
   It uses the three.js copy inside js/lanyard.js (window.SanjidLanyard.THREE). It is a classic script and draws every
   texture on a canvas, so the page also works when opened by double-click.

   The scene engine (lighting, metal materials, base plate, oval conveyor, travelling cards, camera moves and cleanup) is
   adapted from the "Agentic Factory" scene of agentic-3d-templates by Evgeny Shilov. Its story, stations, words and colours
   are replaced. The four helpers it took from three.js's examples (rounded boxes, geometry merging, a studio environment and
   orbit controls) are small versions written for this site.

   MIT License

   Copyright (c) 2026 Evgeny Shilov

   Permission is hereby granted, free of charge, to any person obtaining a copy
   of this software and associated documentation files (the "Software"), to deal
   in the Software without restriction, including without limitation the rights
   to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
   copies of the Software, and to permit persons to whom the Software is
   furnished to do so, subject to the following conditions:

   The above copyright notice and this permission notice shall be included in all
   copies or substantial portions of the Software.

   THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
   IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
   FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
   AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
   LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
   OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
   SOFTWARE. */
(function () {
"use strict";
var TAU = Math.PI * 2;
function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
function ease(t) { t = clamp(t, 0, 1); return 1 - Math.pow(1 - t, 3); }
function easeBack(t) { t = clamp(t, 0, 1); var c = 1.6; return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2); }
function seeded(seed) { var s = seed >>> 0 || 1; return function () { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }
function rr(c, x, y, w, h, r) {
  r = Math.min(r, w / 2, h / 2);
  c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r);
  c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath();
}

/* ---------- helpers in place of three.js's example add-ons ---------- */
function makeHelpers(THREE) {
  /* a box with rounded edges: the corner zones of a subdivided box are pushed onto spheres of radius r */
  function roundedBox(w, h, d, seg, r) {
    var n = seg * 2 + 1, g = new THREE.BoxGeometry(1, 1, 1, n, n, n), pos = g.attributes.position, nor = g.attributes.normal;
    var half = [w / 2, h / 2, d / 2], v = [0, 0, 0], inner = [0, 0, 0], dir = [0, 0, 0], i, k, idx, c, len;
    r = Math.min(r, w / 3, h / 3, d / 3);
    for (i = 0; i < pos.count; i++) {
      v[0] = pos.getX(i); v[1] = pos.getY(i); v[2] = pos.getZ(i);
      for (k = 0; k < 3; k++) {
        idx = Math.round((v[k] + 0.5) * n);
        c = idx <= seg ? -half[k] + r * (idx / seg) : half[k] - r * ((n - idx) / seg);
        inner[k] = clamp(c, -(half[k] - r), half[k] - r);
        dir[k] = c - inner[k];
      }
      len = Math.hypot(dir[0], dir[1], dir[2]) || 1;
      pos.setXYZ(i, inner[0] + dir[0] / len * r, inner[1] + dir[1] / len * r, inner[2] + dir[2] / len * r);
      nor.setXYZ(i, dir[0] / len, dir[1] / len, dir[2] / len);
    }
    g.computeBoundingSphere();
    return g;
  }
  /* joins non-indexed geometries that share the same attributes into one */
  function merge(list) {
    var names = Object.keys(list[0].attributes), out = new THREE.BufferGeometry(), ok = true;
    names.forEach(function (name) {
      if (!ok) { return; }
      var size = list[0].attributes[name].itemSize, total = 0;
      list.forEach(function (g) { var a = g.attributes[name]; if (!a || a.itemSize !== size) { ok = false; } else { total += a.array.length; } });
      if (!ok) { return; }
      var arr = new Float32Array(total), off = 0;
      list.forEach(function (g) { arr.set(g.attributes[name].array, off); off += g.attributes[name].array.length; });
      out.setAttribute(name, new THREE.BufferAttribute(arr, size));
    });
    if (!ok) { out.dispose(); return null; }
    return out;
  }
  /* a soft studio for reflections: a grey room with a few bright panels */
  function studio() {
    var s = new THREE.Scene(), g = new THREE.BoxGeometry(1, 1, 1), mats = [];
    function m(o) { mats.push(o); return o; }
    var room = new THREE.Mesh(g, m(new THREE.MeshStandardMaterial({ color: 0x7c7c7c, side: THREE.BackSide, roughness: 1 })));
    room.scale.set(30, 24, 30); room.position.set(0, 11, 0); s.add(room);
    var bulb = new THREE.PointLight(0xffffff, 650, 30, 2); bulb.position.set(0, 17, 0); s.add(bulb);
    var dull = m(new THREE.MeshStandardMaterial({ color: 0x5e5e5e, roughness: 1 }));
    [[-8, 2, -9, 4, 4, 3], [9, 1.5, 6, 3, 3, 5], [-10, 1, 7, 3, 2, 3], [6, 3, -10, 4, 6, 2]].forEach(function (b) {
      var o = new THREE.Mesh(g, dull); o.position.set(b[0], b[1], b[2]); o.scale.set(b[3], b[4], b[5]); s.add(o);
    });
    function panel(x, y, z, sx, sy, sz, k) {
      var mt = m(new THREE.MeshBasicMaterial({ color: 0xffffff })); mt.color.multiplyScalar(k);
      var o = new THREE.Mesh(g, mt); o.position.set(x, y, z); o.scale.set(sx, sy, sz); s.add(o);
    }
    panel(-14.6, 10, 0, 0.1, 6, 12, 34); panel(14.6, 9, 3, 0.1, 5, 9, 20); panel(0, 19, -14.6, 12, 4, 0.1, 16);
    panel(0, 22.9, 0, 10, 0.1, 10, 10); panel(-6, 6, 14.6, 6, 3, 0.1, 26);
    return { scene: s, dispose: function () { g.dispose(); mats.forEach(function (o) { o.dispose(); }); } };
  }
  /* orbit around a target: drag with the mouse to turn (never with a finger, so a swipe scrolls the page); no zoom, so the wheel scrolls the page */
  function Orbit(camera, el, listen) {
    var self = this, sph = new THREE.Spherical(), off = new THREE.Vector3(), dT = 0, dP = 0, drag = null;
    this.target = new THREE.Vector3(); this.rotate = true; this.autoRotate = false; this.autoSpeed = 0.24;
    this.minPolar = 0.09; this.maxPolar = Math.PI * 0.475; this.damping = 0.065; this.speed = 0.48; this.dragging = false;
    this.onStart = null; this.onEnd = null;
    listen(el, "pointerdown", function (e) {
      if (!self.rotate || e.pointerType !== "mouse" || e.button !== 0) { return; }
      drag = { x: e.clientX, y: e.clientY, id: e.pointerId, sx: e.clientX, sy: e.clientY };
    });
    listen(el, "pointermove", function (e) {
      if (!drag || e.pointerId !== drag.id) { return; }
      if (!self.dragging && Math.abs(e.clientX - drag.sx) + Math.abs(e.clientY - drag.sy) > 5) {
        self.dragging = true;
        try { el.setPointerCapture(e.pointerId); } catch (er) {}
        if (self.onStart) { self.onStart(); }
      }
      if (!self.dragging) { return; }
      var h = el.clientHeight || 1;
      dT -= TAU * (e.clientX - drag.x) / h * self.speed;
      dP -= TAU * (e.clientY - drag.y) / h * self.speed;
      drag.x = e.clientX; drag.y = e.clientY;
    });
    function up(e) {
      if (!drag || e.pointerId !== drag.id) { return; }
      drag = null;
      if (self.dragging) { self.dragging = false; if (self.onEnd) { self.onEnd(); } }
    }
    listen(el, "pointerup", up); listen(el, "pointercancel", up); listen(el, "lostpointercapture", up);
    this.update = function (dt) {
      off.copy(camera.position).sub(self.target);
      sph.setFromVector3(off);
      if (self.autoRotate && !self.dragging) { dT -= TAU / 60 * self.autoSpeed * dt; }
      sph.theta += dT * self.damping; sph.phi += dP * self.damping;
      dT *= 1 - self.damping; dP *= 1 - self.damping;
      sph.phi = clamp(sph.phi, self.minPolar, self.maxPolar);
      sph.makeSafe();
      off.setFromSpherical(sph);
      camera.position.copy(self.target).add(off);
      camera.lookAt(self.target);
    };
  }
  return { roundedBox: roundedBox, merge: merge, studio: studio, Orbit: Orbit };
}

/* ---------- the drawings on the cards (canvas), in the style of the site's illustrations ----------
   Each draws into a 224 × 180 field and the subject's box is given for the label box. No real footage, faces or words. */
var SUBJECT = {
  road: [74, 66, 76, 70], overlap: [84, 30, 76, 120], chat: [10, 18, 160, 84], wave: [50, 40, 160, 100], noise: [20, 36, 184, 108], face: [74, 36, 76, 90]
};
function drawArt(c, kind, X, words) {
  var g, i, x, h, r;
  c.fillStyle = "#12161c"; c.fillRect(0, 0, 224, 180);
  c.strokeStyle = "rgba(255,255,255,.05)"; c.lineWidth = 1;
  for (i = 16; i < 224; i += 16) { c.beginPath(); c.moveTo(i, 0); c.lineTo(i, 180); c.stroke(); }
  for (i = 16; i < 180; i += 16) { c.beginPath(); c.moveTo(0, i); c.lineTo(224, i); c.stroke(); }
  if (kind === "road") {
    g = c.createLinearGradient(0, 0, 0, 180); g.addColorStop(0, "#151b23"); g.addColorStop(0.42, "#1d242e"); g.addColorStop(1, "#0e1217");
    c.fillStyle = g; c.fillRect(0, 0, 224, 180);
    c.fillStyle = "#262d36"; c.beginPath(); c.moveTo(26, 180); c.lineTo(102, 70); c.lineTo(122, 70); c.lineTo(198, 180); c.fill();
    c.strokeStyle = "rgba(242,239,231,.28)"; c.lineWidth = 2;
    c.beginPath(); c.moveTo(26, 180); c.lineTo(102, 70); c.moveTo(198, 180); c.lineTo(122, 70); c.stroke();
    c.strokeStyle = "rgba(242,239,231,.55)"; c.lineWidth = 3; c.setLineDash([9, 11]);
    c.beginPath(); c.moveTo(112, 138); c.lineTo(112, 180); c.stroke(); c.setLineDash([]);
    c.strokeStyle = "rgba(255,255,255,.16)"; c.lineWidth = 2;
    c.beginPath(); c.moveTo(92, 136); c.lineTo(88, 150); c.moveTo(132, 136); c.lineTo(136, 150); c.stroke();
    c.fillStyle = "#2f3742"; rr(c, 88, 72, 48, 20, 7); c.fill();
    c.fillStyle = "#11161c"; rr(c, 93, 76, 38, 11, 3); c.fill();
    c.fillStyle = "#3b4451"; rr(c, 78, 88, 68, 40, 9); c.fill();
    c.fillStyle = "#151a20"; c.fillRect(84, 126, 13, 8); c.fillRect(127, 126, 13, 8);
    c.fillStyle = "#9aa3ad"; rr(c, 104, 110, 16, 7, 2); c.fill();
    c.shadowColor = "#ff4d55"; c.shadowBlur = 16; c.fillStyle = "#ff5a5f";
    rr(c, 82, 100, 15, 8, 3); c.fill(); rr(c, 127, 100, 15, 8, 3); c.fill(); c.shadowBlur = 0;
  } else if (kind === "overlap" || kind === "wave" || kind === "noise") {
    var rand = seeded(kind === "noise" ? 7 : 11);
    if (kind === "overlap") {
      [["#ab9dff", 62, 30, 150, "1"], ["#53d0c4", 118, 86, 204, "2"]].forEach(function (s) {
        c.fillStyle = s[0]; c.globalAlpha = 0.9;
        for (x = s[2]; x <= s[3]; x += 6) { h = 6 + 26 * Math.abs(Math.sin(x * 0.11 + s[1])) * (0.55 + 0.45 * rand()); c.fillRect(x, s[1] - h / 2, 3.2, h); }
        c.globalAlpha = 1;
        c.beginPath(); c.arc(16, s[1], 10, 0, TAU); c.fill();
        c.fillStyle = "#0b0d10"; c.font = "600 12px " + X.mono; c.textAlign = "center"; c.fillText(s[4], 16, s[1] + 4); c.textAlign = "left";
      });
      c.strokeStyle = "rgba(242,239,231,.22)"; c.setLineDash([3, 4]);
      c.beginPath(); c.moveTo(86, 22); c.lineTo(86, 160); c.moveTo(154, 22); c.lineTo(154, 160); c.stroke(); c.setLineDash([]);
    } else if (kind === "wave") {
      c.fillStyle = "#59616b"; rr(c, 16, 68, 18, 32, 9); c.fill();
      c.strokeStyle = "#59616b"; c.lineWidth = 3; c.beginPath(); c.arc(25, 92, 14, 0, Math.PI); c.moveTo(25, 106); c.lineTo(25, 116); c.stroke();
      c.fillStyle = "#e9e6dd";
      for (x = 54; x <= 204; x += 6) { h = 8 + 70 * Math.pow(Math.abs(Math.sin(x * 0.045)), 1.4) * Math.min(1, (x - 50) / 30, (210 - x) / 30); c.fillRect(x, 90 - h / 2, 3.2, h); }
    } else {
      c.fillStyle = "#8d8b83";
      for (x = 22; x <= 202; x += 4) { h = 6 + 80 * Math.pow(rand(), 2.2); c.fillRect(x, 90 - h / 2, 2.4, h); }
      c.strokeStyle = "rgba(242,239,231,.3)"; c.lineWidth = 1.5;
      for (i = 0; i < 3; i++) { c.beginPath(); for (x = 20; x <= 204; x += 6) { c.lineTo(x, 150 + i * 7 + Math.sin(x * 0.4 + i) * 2.5); } c.stroke(); }
    }
  } else if (kind === "chat") {
    c.fillStyle = "#262d36"; rr(c, 12, 20, 156, 80, 16); c.fill();
    c.beginPath(); c.moveTo(38, 98); c.lineTo(30, 118); c.lineTo(58, 99); c.fill();
    c.fillStyle = "#353e4a"; rr(c, 26, 46, 108, 26, 13); c.fill();
    c.fillStyle = "#e9e6dd"; c.font = "600 13px " + X.mono; c.fillText(words.chat || "", 36, 63);
    c.strokeStyle = "#e9e6dd"; c.lineWidth = 2.5; c.lineJoin = "round";
    c.beginPath(); c.moveTo(142, 34); c.lineTo(150, 42); c.lineTo(142, 50); c.lineTo(150, 58); c.lineTo(142, 66); c.stroke();
    c.font = "700 22px " + X.sans; c.fillText("!", 152, 88);
    c.fillStyle = "#59616b"; c.beginPath(); c.arc(184, 126, 13, 0, TAU); c.fill();
    c.beginPath(); c.ellipse(184, 166, 24, 20, 0, Math.PI, 0); c.fill();
    c.strokeStyle = "rgba(242,239,231,.4)"; c.lineWidth = 2; c.setLineDash([4, 4]);
    c.beginPath(); c.moveTo(150, 104); c.quadraticCurveTo(160, 118, 166, 122); c.stroke(); c.setLineDash([]);
  } else {
    g = c.createLinearGradient(0, 0, 0, 180); g.addColorStop(0, "#2b323c"); g.addColorStop(1, "#1a1f26");
    c.fillStyle = g; c.fillRect(0, 0, 224, 180);
    c.fillStyle = "#3a4350"; c.beginPath(); c.ellipse(112, 186, 64, 50, 0, Math.PI, 0); c.fill();
    c.fillStyle = "#c9c4b8"; c.beginPath(); c.arc(112, 80, 32, 0, TAU); c.fill();
    c.fillStyle = "#4a4f56"; c.beginPath(); c.arc(112, 74, 33, Math.PI * 1.05, Math.PI * 1.95); c.fill();
    c.fillStyle = "#1b1f25"; c.beginPath(); c.arc(100, 82, 3.4, 0, TAU); c.arc(124, 82, 3.4, 0, TAU); c.fill();
    c.strokeStyle = "#1b1f25"; c.lineWidth = 2.5; c.beginPath(); c.arc(112, 92, 10, 0.2 * Math.PI, 0.8 * Math.PI); c.stroke();
    c.strokeStyle = "rgba(242,239,231,.18)"; c.lineWidth = 2; c.strokeRect(6, 6, 212, 168);
  }
}

function mount(root, data, hooks) {
  hooks = hooks || {};
  var THREE = window.SanjidLanyard && window.SanjidLanyard.THREE;
  var cleanups = [], dead = false, raf = 0;
  function listen(t, type, fn, opt) { t.addEventListener(type, fn, opt); cleanups.push(function () { t.removeEventListener(type, fn, opt); }); }
  function destroy() {
    if (dead) { return; }
    dead = true;
    if (raf) { cancelAnimationFrame(raf); raf = 0; }
    for (var i = cleanups.length - 1; i >= 0; i--) { try { cleanups[i](); } catch (e) {} }
    cleanups.length = 0;
  }
  function fail(e) {
    if (dead) { return; }
    destroy();
    if (hooks.onError) { hooks.onError(e); }
  }
  if (!THREE) { setTimeout(function () { if (hooks.onError) { hooks.onError(new Error("three.js is missing")); } }, 0); return null; }
  try { return build(); } catch (e) { fail(e); return null; }

  function build() {
    var H = makeHelpers(THREE), F = data.fonts, C = data.colors, T = data.text, cards = data.cards.slice(0, 12), N = cards.length;
    var W = function () { return root.clientWidth; }, Hh = function () { return root.clientHeight; };
    var scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(33, Math.max(1, W()) / Math.max(1, Hh()), 0.1, 150);
    var renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "high-performance" });
    var phone = W() < 700, pixelRatio = Math.min(window.devicePixelRatio || 1, 1.5);
    renderer.setClearColor(0x000000, 0);
    renderer.setPixelRatio(pixelRatio);
    renderer.setSize(Math.max(1, W()), Math.max(1, Hh()));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFShadowMap;
    var canvas = renderer.domElement;
    canvas.className = "df-canvas";
    canvas.setAttribute("aria-hidden", "true");
    canvas.style.touchAction = "pan-y pinch-zoom"; /* a finger swipe over the scene scrolls the page */
    root.appendChild(canvas);
    var bbEl = document.createElement("span");
    bbEl.className = "bb df-bb";
    bbEl.hidden = true;
    root.appendChild(bbEl);
    var textures = [];
    cleanups.push(function () {
      scene.traverse(function (o) {
        if (o.geometry) { o.geometry.dispose(); }
        (o.material ? (Array.isArray(o.material) ? o.material : [o.material]) : []).forEach(function (m) { m.dispose(); });
      });
      geometries.forEach(function (g) { g.dispose(); });
      textures.forEach(function (t) { t.dispose(); });
      env.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
      if (canvas.parentNode) { canvas.parentNode.removeChild(canvas); }
      if (bbEl.parentNode) { bbEl.parentNode.removeChild(bbEl); }
    });
    var orbit = new H.Orbit(camera, canvas, listen);
    orbit.rotate = !window.matchMedia("(pointer: coarse)").matches;

    /* light and reflections (as in the base scene; the warm light is less orange) */
    var pmrem = new THREE.PMREMGenerator(renderer), room = H.studio(), env = pmrem.fromScene(room.scene, 0.04);
    scene.environment = env.texture;
    scene.environmentIntensity = 0.62;
    room.dispose(); pmrem.dispose();
    scene.add(new THREE.HemisphereLight(0xdbe5f4, 0x29211a, 2));
    var key = new THREE.DirectionalLight(0xfff1d8, 4.2);
    key.position.set(-4, 12, 7);
    key.castShadow = true;
    key.shadow.mapSize.set(phone ? 1024 : 2048, phone ? 1024 : 2048);
    Object.assign(key.shadow.camera, { left: -10, right: 10, top: 9, bottom: -9, near: 0.5, far: 35 });
    key.shadow.normalBias = 0.035; key.shadow.bias = -0.0002; key.shadow.radius = 4;
    scene.add(key);
    var rim = new THREE.DirectionalLight(0xc4d4ed, 3.1); rim.position.set(3, 7, -8); scene.add(rim);
    var warm = new THREE.PointLight(0xffdcb0, 24, 20, 2); warm.position.set(-4, 5, 3); scene.add(warm);
    var front = new THREE.DirectionalLight(0xffffff, 1); front.position.set(5, 3, 10); scene.add(front);

    /* materials: dark graphite and warm off-white metal; the lights take the colour of the data */
    var cGood = new THREE.Color(C.good), cBad = new THREE.Color(C.bad), cFix = new THREE.Color(C.fix), cGood2 = new THREE.Color(C.good2);
    var mode = data.mode === "bad" ? "bad" : "good", glowCol = new THREE.Color().copy(mode === "good" ? cGood : cBad);
    function mat(color, metal, rough, extra) { return new THREE.MeshStandardMaterial(Object.assign({ color: color, metalness: metal, roughness: rough }, extra || {})); }
    var M = {
      body: mat(0x30363f, 0.75, 0.29), base: mat(0x292f37, 0.85, 0.32), edge: mat(0x707986, 0.85, 0.24), chrome: mat(0xc3cad0, 0.92, 0.18),
      dark: mat(0x12171d, 0.45, 0.38), rubber: mat(0x0b1015, 0.1, 0.6), ivory: mat(0xe0ded4, 0.48, 0.26), warm: mat(0xcfc8b8, 0.7, 0.28),
      light: mat(glowCol.getHex(), 0.2, 0.25, { emissive: glowCol.getHex(), emissiveIntensity: 1.5 })
    };
    var glowMats = [M.light];
    function glowMat(k) { var m = M.light.clone(); m.emissiveIntensity = k; glowMats.push(m); return m; }

    var geometries = new Map();
    function boxGeo(w, h, d, r) {
      r = r === undefined ? 0.04 : r;
      var k = "b" + w + "," + h + "," + d + "," + r;
      if (!geometries.has(k)) { geometries.set(k, r ? H.roundedBox(w, h, d, 2, r) : new THREE.BoxGeometry(w, h, d)); }
      return geometries.get(k);
    }
    function box(p, w, h, d, x, y, z, m, r) {
      var o = new THREE.Mesh(boxGeo(w, h, d, r), m || M.body);
      o.position.set(x, y, z); o.castShadow = true; o.receiveShadow = true; p.add(o); return o;
    }
    function cyl(p, r, h, x, y, z, m, r2, seg) {
      r2 = r2 === undefined ? r : r2; seg = seg || 24;
      var k = "c" + r + "," + r2 + "," + h + "," + seg;
      if (!geometries.has(k)) { geometries.set(k, new THREE.CylinderGeometry(r, r2, h, seg)); }
      var o = new THREE.Mesh(geometries.get(k), m || M.chrome);
      o.position.set(x, y, z); o.castShadow = true; o.receiveShadow = true; p.add(o); return o;
    }
    function ball(p, r, x, y, z, m) {
      var k = "s" + r;
      if (!geometries.has(k)) { geometries.set(k, new THREE.SphereGeometry(r, 16, 12)); }
      var o = new THREE.Mesh(geometries.get(k), m || M.chrome); o.position.set(x, y, z); p.add(o); return o;
    }
    function tube(p, pts, r, m) {
      var curve = new THREE.CatmullRomCurve3(pts.map(function (q) { return new THREE.Vector3(q[0], q[1], q[2]); }));
      var o = new THREE.Mesh(new THREE.TubeGeometry(curve, Math.max(12, pts.length * 7), r, 8, false), m || M.chrome);
      o.castShadow = true; p.add(o); return o;
    }
    function screw(p, x, y, z) { cyl(p, 0.055, 0.026, x, y, z, M.chrome, undefined, 12); box(p, 0.068, 0.005, 0.009, x, y + 0.014, z, M.dark, 0); }
    function canvasTexture(w, h, draw) {
      var c = document.createElement("canvas"); c.width = w; c.height = h;
      var ctx = c.getContext("2d"), t = new THREE.CanvasTexture(c);
      t.colorSpace = THREE.SRGBColorSpace;
      t.anisotropy = Math.min(4, renderer.capabilities.getMaxAnisotropy());
      textures.push(t);
      var o = { texture: t, canvas: c, ctx: ctx, w: w, h: h, draw: draw };
      o.redraw = function () { ctx.clearRect(0, 0, w, h); draw(ctx, w, h); t.needsUpdate = true; };
      if (draw) { draw(ctx, w, h); }
      return o;
    }
    function font(size, weight, fam) { return (weight || 500) + " " + size + "px " + (fam || F.mono); }
    function print(c, txt, x, y, size, color, weight, fam, maxW) {
      var s = size;
      c.font = font(s, weight, fam);
      if (maxW) { while (s > 8 && c.measureText(txt).width > maxW) { s -= 1; c.font = font(s, weight, fam); } }
      c.fillStyle = color || "#f2efe7";
      c.fillText(txt, x, y);
      return s;
    }
    function screen(p, w, h, x, y, z, tex) {
      var m = new THREE.MeshBasicMaterial({ map: tex.texture || tex, toneMapped: false });
      var o = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m); o.position.set(x, y, z); p.add(o); return o;
    }
    function tick(c, x, y, s, color, lw) {
      c.strokeStyle = color; c.lineWidth = lw || s * 0.16; c.lineCap = "round"; c.lineJoin = "round";
      c.beginPath(); c.moveTo(x - s * 0.42, y); c.lineTo(x - s * 0.12, y + s * 0.3); c.lineTo(x + s * 0.45, y - s * 0.34); c.stroke();
    }
    function cross(c, x, y, s, color, lw) {
      c.strokeStyle = color; c.lineWidth = lw || s * 0.16; c.lineCap = "round";
      c.beginPath(); c.moveTo(x - s * 0.34, y - s * 0.34); c.lineTo(x + s * 0.34, y + s * 0.34); c.moveTo(x + s * 0.34, y - s * 0.34); c.lineTo(x - s * 0.34, y + s * 0.34); c.stroke();
    }
    /* a card's drawing at any size; blurred by drawing it small and scaling it up */
    var scratch = document.createElement("canvas");
    function art(c, cd, x, y, w, h, opt) {
      opt = opt || {};
      var s = SUBJECT[cd.art] || SUBJECT.road;
      if (opt.blur) {
        scratch.width = 46; scratch.height = 37;
        var sc = scratch.getContext("2d");
        sc.save(); sc.scale(46 / 224, 37 / 180); drawArt(sc, cd.art, F, T.art || {}); sc.restore();
        c.save(); rr(c, x, y, w, h, 12); c.clip(); c.imageSmoothingEnabled = true; c.drawImage(scratch, x, y, w, h); c.restore();
      } else {
        c.save(); rr(c, x, y, w, h, 12); c.clip(); c.translate(x, y); c.scale(w / 224, h / 180);
        if (opt.mirror) { c.translate(224, 0); c.scale(-1, 1); }
        drawArt(c, cd.art, F, T.art || {}); c.restore();
      }
      var sx = opt.mirror ? 224 - s[0] - s[2] : s[0];
      return { x: x + sx * w / 224, y: y + s[1] * h / 180, w: s[2] * w / 224, h: s[3] * h / 180 };
    }
    /* the box of a label, drawn corner by corner: p from 0 (none) to 1 (all four corners) */
    function cornersP(c, x, y, w, h, color, len, lw, p) {
      var q = [[x, y, 1, 1], [x + w, y, -1, 1], [x + w, y + h, -1, -1], [x, y + h, 1, -1]];
      c.strokeStyle = color; c.lineWidth = lw; c.lineCap = "square";
      q.forEach(function (o, k) {
        var f = clamp(p * 4 - k, 0, 1), l = len * f;
        if (f <= 0) { return; }
        c.beginPath(); c.moveTo(o[0], o[1] + o[3] * l); c.lineTo(o[0], o[1]); c.lineTo(o[0] + o[2] * l, o[1]); c.stroke();
      });
    }
    function mark(c, kind, x, y, s, color, lw) {
      if (kind === "check") { tick(c, x, y, s, color, lw); }
      else if (kind === "cross") { cross(c, x, y, s, color, lw); }
      else if (kind === "fix") {
        c.strokeStyle = color; c.lineWidth = lw; c.lineCap = "round";
        c.beginPath(); c.arc(x, y, s * 0.38, 0.4, TAU - 0.6); c.stroke();
        c.beginPath(); c.moveTo(x + s * 0.23, y - s * 0.5); c.lineTo(x + s * 0.38, y - s * 0.23); c.lineTo(x + s * 0.12, y - s * 0.15); c.stroke();
      }
    }
    /* a card's face. st.tag: "none" (no label yet), "good", "bad" or "wrong" (the one mistake QA will catch); st.box: how much of the
       box is drawn (0 to 1); st.off: the box misses the subject; st.blur: rushed; st.mark: "", "check", "cross" or "fix";
       st.stamp: "ok" (checked) or "no" (not checked) */
    function drawCard(c, w, h, cd, st) {
      c.clearRect(0, 0, w, h);
      c.fillStyle = "#0d1014"; rr(c, 0, 0, w, h, 18); c.fill();
      c.strokeStyle = "#2a2f36"; c.lineWidth = 2; rr(c, 1, 1, w - 2, h - 2, 17); c.stroke();
      var s = art(c, cd, 14, 14, 228, 184, { blur: st.blur });
      var col = st.mark === "fix" ? C.fix : st.tag === "bad" ? C.bad : C.good;
      if (st.box > 0) {
        if (st.off) { cornersP(c, s.x + s.w * 0.34, s.y + s.h * 0.3, s.w * 1.05, s.h * 0.95, col, 14, 4, st.box); }
        else { cornersP(c, s.x - 3, s.y - 3, s.w + 6, s.h + 6, col, 14, 4, st.box); }
      }
      if (st.stamp === "ok") {
        c.save(); c.translate(204, 50); c.rotate(-0.2);
        c.fillStyle = "rgba(11,13,16,.75)"; c.beginPath(); c.arc(0, 0, 30, 0, TAU); c.fill();
        c.strokeStyle = C.good; c.lineWidth = 4; c.beginPath(); c.arc(0, 0, 30, 0, TAU); c.stroke();
        c.lineWidth = 1.5; c.beginPath(); c.arc(0, 0, 23, 0, TAU); c.stroke();
        tick(c, 1, 2, 28, C.good, 6); c.restore();
      } else if (st.stamp === "no") {
        c.save(); c.translate(128, 150); c.rotate(-0.12);
        c.fillStyle = "rgba(11,13,16,.8)"; rr(c, -100, -22, 200, 44, 10); c.fill();
        c.strokeStyle = C.bad; c.lineWidth = 3; c.setLineDash([9, 6]); rr(c, -100, -22, 200, 44, 10); c.stroke(); c.setLineDash([]);
        c.textAlign = "center"; print(c, String(T.notChecked || "").toUpperCase(), 0, 7, 19, C.bad, 700, F.mono, 180); c.textAlign = "left"; c.restore();
      }
      print(c, (T.labelWord || "").toUpperCase(), 16, 232, 15, C.fa, 500);
      if (st.mark === "fix") { c.textAlign = "right"; print(c, (T.sentBack || "").toUpperCase(), w - 16, 232, 15, C.fix, 600, F.mono, 130); c.textAlign = "left"; }
      if (st.tag === "none") {
        c.strokeStyle = C.fa; c.lineWidth = 2; c.setLineDash([7, 6]); rr(c, 14, 248, 228, 56, 14); c.stroke(); c.setLineDash([]);
        c.fillStyle = "#2a3038"; c.beginPath(); c.arc(42, 276, 15, 0, TAU); c.fill();
        c.textAlign = "center"; print(c, "?", 42, 284, 22, "#e9e6dd", 700, F.mono);
        print(c, (T.noLabel || "").toUpperCase(), 148, 284, 19, C.fa, 500, F.mono, 168); c.textAlign = "left";
      } else {
        c.fillStyle = col; rr(c, 14, 248, 228, 56, 14); c.fill();
        print(c, st.tag === "good" ? cd.good : cd.bad, 30, 284, 20, "#0b0d10", 600, F.mono, st.mark ? 160 : 196);
        if (st.mark) { mark(c, st.mark, 216, 276, 26, "#0b0d10", 4); }
      }
      print(c, String(cd.label || "").toUpperCase(), 16, h - 30, 15, C.mu, 500, F.mono, w - 32);
    }

    var machine = new THREE.Group(); scene.add(machine);
    var platform = new THREE.Group(); machine.add(platform);
    var floor = new THREE.Mesh(new THREE.PlaneGeometry(70, 70), new THREE.ShadowMaterial({ opacity: 0.23 }));
    floor.rotation.x = -Math.PI / 2; floor.position.y = -0.43; floor.receiveShadow = true; scene.add(floor);
    var shadowTex = canvasTexture(128, 128, function (c, w, h) {
      var g = c.createRadialGradient(64, 64, 12, 64, 64, 64);
      g.addColorStop(0, "rgba(0,0,0,.8)"); g.addColorStop(0.55, "rgba(0,0,0,.45)"); g.addColorStop(1, "rgba(0,0,0,0)");
      c.fillStyle = g; c.fillRect(0, 0, w, h);
    });
    var contact = new THREE.Mesh(new THREE.PlaneGeometry(18, 13), new THREE.MeshBasicMaterial({ map: shadowTex.texture, transparent: true, depthWrite: false, opacity: 0.65 }));
    contact.rotation.x = -Math.PI / 2; contact.position.y = -0.415; platform.add(contact);

    /* the base plate, with the facts of the portfolio engraved at the front */
    box(platform, 12.8, 0.38, 8.25, 0, -0.09, 0, M.base, 0.17);
    box(platform, 12.6, 0.055, 8.08, 0, 0.13, 0, M.edge, 0.11);
    box(platform, 12.49, 0.09, 7.96, 0, 0.19, 0, M.body, 0.1);
    box(platform, 12.55, 0.027, 8.02, 0, -0.19, 0, M.dark, 0.06);
    var stripMat = glowMat(0);
    box(platform, 11.9, 0.026, 0.032, 0, -0.17, 4.115, stripMat, 0.01);
    [-5.6, 5.6].forEach(function (x) { [-3.35, 3.35].forEach(function (z) { cyl(platform, 0.39, 0.25, x, -0.31, z, M.rubber); cyl(platform, 0.29, 0.09, x, -0.4, z, M.dark); screw(platform, x, 0.253, z); }); });
    [-6.02, 6.02].forEach(function (x) { [-3.73, 3.73].forEach(function (z) { screw(platform, x, 0.255, z); }); });
    var facts = data.plate || [];
    var engraving = canvasTexture(1536, 176, function (c, w, h) {
      c.fillStyle = "#252b32"; c.fillRect(0, 0, w, h);
      c.strokeStyle = "#4d545c"; c.lineWidth = 2; c.strokeRect(2, 2, w - 4, h - 4);
      print(c, (T.plateTitle || "").toUpperCase(), 40, 62, 26, "#d9d8cd", 600, F.mono, 520);
      var colW = (w - 80) / Math.max(1, facts.length);
      facts.forEach(function (f, i) {
        var x = 40 + i * colW;
        print(c, f.value, x, 138, 64, "#e9e6dd", 400, F.serif);
        c.font = font(64, 400, F.serif);
        var vw = c.measureText(f.value).width;
        print(c, f.label.toUpperCase(), x + vw + 16, 128, 17, "#9aa1a8", 500, F.mono, colW - vw - 40);
      });
    });
    var plateText = screen(platform, 7.35, 0.84, -0.4, 0.25, 3.51, engraving);
    plateText.rotation.x = -Math.PI / 2;
    for (var gi = 0; gi < 16; gi++) { box(platform, 0.015, 0.009, 0.11 + (gi % 4) * 0.035, -5.6 + gi * 0.09, 0.249, 3.5, M.edge, 0); }
    var lineMat = new THREE.LineBasicMaterial({ color: 0x69717a, transparent: true, opacity: 0.12 }), pts = [];
    [7.5, 8.1].forEach(function (r) { for (var i = 0; i < 120; i++) { [i, i + 1].forEach(function (j) { var a = j / 120 * TAU; pts.push(new THREE.Vector3(Math.cos(a) * r, -0.4, Math.sin(a) * r * 0.72)); }); } });
    scene.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(pts), lineMat));

    /* the five stations in flow order, clockwise from the left; the last one is nearest the viewer */
    var POS = [[-4.15, 0.29, -0.65], [-1.65, 0.29, -2.03], [1.5, 0.29, -2.08], [4.03, 0.29, 0.12], [0.93, 0.29, 1.85]];
    var TOP = [3.3, 2.95, 3.0, 2.72, 2.0]; /* the top of each station (the inbox, the network board, the test screen) for pins and framing */
    var stations = POS.map(function (p, i) {
      var group = new THREE.Group();
      group.position.set(p[0], p[1], p[2]);
      machine.add(group);
      var gm = glowMat(0.5);
      box(group, 2.05, 0.12, 1.78, 0, 0.03, 0, M.dark, 0.1);
      box(group, 1.97, 0.03, 1.7, 0, 0.12, 0, gm, 0.09);
      box(group, 2.03, 0.17, 1.75, 0, 0.215, 0, M.body, 0.1);
      [-0.85, 0.85].forEach(function (x) { [-0.7, 0.7].forEach(function (z) { screw(group, x, 0.311, z); }); });
      var plaque = canvasTexture(512, 116, function (c) {
        c.fillStyle = "#151a20"; c.fillRect(0, 0, 512, 116);
        print(c, (i < 9 ? "0" : "") + (i + 1), 24, 76, 42, "#e9e6dd", 550);
        print(c, String(T.stations[i] || "").toUpperCase(), 111, 73, 32, "#c9ccca", 550, F.mono, 380);
      });
      screen(group, 1.54, 0.345, 0, 0.27, 0.891, plaque);
      return { group: group, base: new THREE.Vector3(p[0], p[1], p[2]), glow: gm, index: i, top: TOP[i] };
    });

    /* 1 · Raw data (rebuilt from the cabinet): the files of the round wait in the inbox on top, the screen lists the kinds of
       files with no label and lights up the kind of the file being collected */
    var s1 = stations[0].group;
    box(s1, 1.75, 1.77, 1.02, 0, 1.24, -0.13, M.body, 0.12);
    box(s1, 1.58, 0.13, 1.09, 0, 2.16, -0.13, M.ivory, 0.04);
    box(s1, 1.47, 1.38, 0.055, 0, 1.31, 0.405, M.dark, 0.025);
    var rawHi = -1, TYPE = { road: 0, overlap: 1, wave: 1, noise: 1, chat: 2, face: 3 };
    var rawTex = canvasTexture(480, 460, function (c, w, h) {
      var col = mode === "good" ? C.good : C.bad;
      c.fillStyle = "#161b21"; c.fillRect(0, 0, w, h);
      print(c, String(T.stations[0] || "").toUpperCase(), 30, 52, 26, "#e8e6dd", 600, F.mono, 420);
      (T.types || []).forEach(function (t, i) {
        var y = 84 + i * 90, on = i === rawHi;
        c.fillStyle = on ? "#27302f" : "#222932"; rr(c, 22, y, 436, 74, 10); c.fill();
        if (on) { c.strokeStyle = col; c.lineWidth = 4; rr(c, 24, y + 2, 432, 70, 9); c.stroke(); }
        c.fillStyle = on ? col : "#3a434e"; rr(c, 38, y + 17, 40, 40, 8); c.fill();
        print(c, t, 96, y + 46, 24, "#e6e4dc", 500, F.sans, 170);
        c.strokeStyle = C.fa; c.lineWidth = 2; c.setLineDash([6, 5]); rr(c, 280, y + 19, 160, 36, 18); c.stroke(); c.setLineDash([]);
        c.textAlign = "center"; print(c, String(T.noLabel || "").toUpperCase(), 360, y + 43, 15, C.fa, 500, F.mono, 140); c.textAlign = "left";
      });
    });
    screen(s1, 1.31, 1.255, 0, 1.37, 0.44, rawTex);
    box(s1, 1.27, 0.075, 0.29, 0, 0.57, 0.55, M.chrome, 0.02);
    for (gi = 0; gi < 3; gi++) { box(s1, 1.15, 0.021, 0.12, 0, 0.58 + gi * 0.15, -0.35, M.edge, 0.006); }
    tube(s1, [[0.69, 0.43, -0.2], [0.89, 0.65, -0.2], [0.89, 1.8, -0.2], [0.65, 1.99, -0.2]], 0.033, M.chrome);
    box(s1, 1.26, 0.07, 1.06, 0, 2.27, -0.13, M.dark, 0.03);
    [-0.6, 0.6].forEach(function (x) { box(s1, 0.05, 0.16, 1.06, x, 2.34, -0.13, M.chrome, 0.015); });
    box(s1, 1.1, 0.024, 0.03, 0, 2.31, 0.41, glowMat(0.9), 0.005);

    /* 2 · Annotation & QA (rebuilt from the engine, without the film reels): two stops. At Label a head comes down and draws a box
       and a tag on the file; at Check a scanner sweeps it while a row of lights (one per step of the process) comes on. A sign says
       whose work it is. The arms are placed over the belt once the belt exists (below) */
    var s2 = stations[1].group;
    box(s2, 1.74, 0.62, 1.33, 0, 0.65, -0.05, M.ivory, 0.13);
    box(s2, 1.5, 0.1, 1.16, 0, 0.99, -0.04, M.body, 0.025);
    [-0.68, 0.68].forEach(function (x) { cyl(s2, 0.065, 1.73, x, 1.35, -0.18, M.chrome); box(s2, 0.22, 1.8, 0.22, x, 1.37, -0.44, M.ivory, 0.035); });
    box(s2, 1.82, 0.27, 0.4, 0, 2.28, -0.35, M.body, 0.045);
    box(s2, 1.55, 0.06, 0.06, 0, 2.13, -0.115, M.chrome, 0.01);
    var head = new THREE.Group(); head.userData.moving = true; s2.add(head);
    head.position.set(-0.5, 1.98, 1.4);
    box(head, 0.42, 0.34, 0.4, 0, 0, 0, M.body, 0.05);
    cyl(head, 0.1, 0.12, 0, -0.22, 0, M.chrome, 0.04);
    var headStrip = glowMat(1.2);
    box(head, 0.26, 0.045, 0.022, 0, 0.08, 0.21, headStrip, 0.01);
    var beam = cyl(head, 0.014, 0.34, 0, -0.44, 0, glowMat(2.6), 0.014, 8);
    beam.castShadow = false;
    var L = clamp(data.steps || 5, 1, 8), qaLights = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.06, 0.06, 0.05, 16), new THREE.MeshBasicMaterial({ toneMapped: false }), L);
    for (gi = 0; gi < L; gi++) {
      var dm = new THREE.Object3D(); dm.position.set(L === 1 ? 0 : -0.62 + gi * 1.24 / (L - 1), 1.06, 0.42); dm.updateMatrix();
      qaLights.setMatrixAt(gi, dm.matrix); qaLights.setColorAt(gi, new THREE.Color(0x1a1e24));
    }
    s2.add(qaLights);
    for (gi = 0; gi < 5; gi++) { box(s2, 0.08, 0.03, 0.22, -0.38 + gi * 0.19, 1.011, -0.12, M.edge, 0.005); }
    box(s2, 1.34, 0.46, 0.07, 0, 2.68, -0.33, M.ivory, 0.03);
    var badge = canvasTexture(512, 160, function (c, w, h) {
      c.fillStyle = "#14191f"; c.fillRect(0, 0, w, h);
      var good = mode === "good", col = good ? C.good : C.bad;
      if (good) { c.fillStyle = col; rr(c, 24, 28, 464, 104, 52); c.fill(); tick(c, 92, 80, 54, "#0b0d10", 9); }
      else { c.strokeStyle = col; c.lineWidth = 6; rr(c, 27, 31, 458, 98, 49); c.stroke(); cross(c, 92, 80, 50, col, 8); }
      c.textAlign = "center"; print(c, String((good ? T.badge.good : T.badge.bad) || "").toUpperCase(), 290, 98, 46, good ? "#0b0d10" : col, 700, F.mono, 300); c.textAlign = "left";
    });
    screen(s2, 1.26, 0.394, 0, 2.68, -0.29, badge);

    /* 3 · Train (rebuilt from the admin console): the console screen draws a learning curve, smooth with good data and jagged with bad */
    var s3 = stations[2].group;
    box(s3, 1.9, 0.66, 1.36, 0, 0.67, -0.04, M.body, 0.11);
    var con = new THREE.Group(); con.position.set(0, 1.22, -0.02); con.rotation.x = 0.3; s3.add(con);
    box(con, 1.76, 0.12, 1.27, 0, 0, 0, M.ivory, 0.04);
    var curve = canvasTexture(640, 340, null);
    function drawCurve(progress) {
      var c = curve.ctx, good = mode === "good", col = good ? C.good : C.bad, i, x, y, n = 80;
      c.fillStyle = "#111820"; c.fillRect(0, 0, 640, 340);
      print(c, String(T.curve || "").toUpperCase(), 26, 46, 22, "#acb9b8", 550, F.mono, 400);
      c.textAlign = "right"; print(c, String((good ? T.modes.good : T.modes.bad) || "").toUpperCase(), 614, 46, 18, col, 600, F.mono, 220); c.textAlign = "left";
      c.strokeStyle = "rgba(255,255,255,.08)"; c.lineWidth = 1;
      for (i = 0; i < 5; i++) { c.beginPath(); c.moveTo(30, 80 + i * 56); c.lineTo(612, 80 + i * 56); c.stroke(); }
      c.strokeStyle = "rgba(255,255,255,.25)"; c.beginPath(); c.moveTo(30, 70); c.lineTo(30, 310); c.lineTo(612, 310); c.stroke();
      var rand = seeded(5), end = Math.max(2, Math.round(clamp(progress, 0.03, 1) * n));
      c.strokeStyle = col; c.lineWidth = 5; c.lineJoin = "round"; c.shadowColor = col; c.shadowBlur = 10;
      c.beginPath();
      for (i = 0; i <= end; i++) {
        var t = i / n, v;
        if (good) { v = 0.08 + 0.84 * Math.exp(-4.2 * t) + (rand() - 0.5) * 0.05 * (1 - t); }
        else { v = 0.55 + (rand() - 0.5) * 0.55 + 0.12 * Math.sin(t * 30); }
        x = 34 + t * 572; y = 306 - clamp(v, 0.02, 0.98) * 232;
        if (i) { c.lineTo(x, y); } else { c.moveTo(x, y); }
      }
      c.stroke(); c.shadowBlur = 0;
      curve.texture.needsUpdate = true;
    }
    drawCurve(0.05);
    var cs = screen(con, 1.53, 0.79, 0, 0.067, -0.17, curve); cs.rotation.x = -Math.PI / 2;
    for (gi = 0; gi < 4; gi++) {
      var tx = -0.57 + gi * 0.38;
      cyl(con, 0.074, 0.035, tx, 0.1, 0.45, M.dark);
      cyl(con, 0.025, 0.15, tx, 0.19, 0.45, M.chrome).rotation.x = gi % 2 ? 0.4 : -0.4;
    }
    for (gi = 0; gi < 7; gi++) { box(s3, 0.55, 0.027, 0.02, 0, 0.46 + gi * 0.05, 0.655, M.dark, 0.003); }
    cyl(s3, 0.05, 0.78, 0, 1.45, -0.7, M.chrome);
    cyl(s3, 0.2, 0.08, 0, 1.08, -0.7, M.dark);
    /* the AI model: a small neural network on a board, three columns of nodes joined by links. The file's tag flies in as a packet
       and pulses run through it; with good data the same links light up every time and settle into one pattern, with bad data
       the pulses scatter over other links and the glow flickers */
    box(s3, 1.8, 1.24, 0.1, 0, 2.32, -0.72, M.ivory, 0.045);
    var netTex = canvasTexture(512, 352, function (c, w, h) {
      c.fillStyle = "#10161c"; c.fillRect(0, 0, w, h);
      c.strokeStyle = "rgba(255,255,255,.05)"; c.lineWidth = 1;
      for (var q = 32; q < w; q += 32) { c.beginPath(); c.moveTo(q, 0); c.lineTo(q, h); c.stroke(); }
      for (q = 32; q < h; q += 32) { c.beginPath(); c.moveTo(0, q); c.lineTo(w, q); c.stroke(); }
      print(c, String(T.model || "").toUpperCase(), 22, 38, 22, "#acb9b8", 600, F.mono, 300);
    });
    screen(s3, 1.66, 1.1, 0, 2.32, -0.664, netTex);
    var LAYERS = [3, 4, 2], NX = [-0.56, 0, 0.56], nodeP = [], links = [];
    LAYERS.forEach(function (n, l) { for (var q = 0; q < n; q++) { nodeP.push({ l: l, k: q, p: new THREE.Vector3(NX[l], 2.26 + ((n - 1) / 2 - q) * 0.27, -0.6) }); } });
    nodeP.forEach(function (a, ia) {
      nodeP.forEach(function (b2, ib) {
        if (b2.l !== a.l + 1) { return; }
        /* the pattern good data teaches: every input feeds one hidden node, every hidden node one output */
        var pat = a.l === 0 ? b2.k % 3 === a.k : b2.k === (a.k < 2 ? 0 : 1);
        links.push({ a: ia, b: ib, l: a.l, pat: pat, w: 0 });
      });
    });
    var dummyN = new THREE.Object3D(), netMat = function () { return new THREE.MeshBasicMaterial({ toneMapped: false }); };
    var nodeMesh = new THREE.InstancedMesh(new THREE.SphereGeometry(0.068, 16, 12), netMat(), nodeP.length);
    var linkMesh = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.014, 0.014, 1, 6, 1, true), netMat(), links.length);
    var pulseMesh = new THREE.InstancedMesh(new THREE.SphereGeometry(0.045, 10, 8), netMat(), 12);
    [nodeMesh, linkMesh, pulseMesh].forEach(function (o) { o.userData.moving = true; s3.add(o); });
    nodeP.forEach(function (n, q) { dummyN.position.copy(n.p); dummyN.rotation.set(0, 0, 0); dummyN.scale.setScalar(1); dummyN.updateMatrix(); nodeMesh.setMatrixAt(q, dummyN.matrix); nodeMesh.setColorAt(q, new THREE.Color(0x4a535e)); });
    links.forEach(function (lk, q) {
      var a = nodeP[lk.a].p, b2 = nodeP[lk.b].p, d = b2.clone().sub(a);
      dummyN.position.copy(a).addScaledVector(d, 0.5);
      dummyN.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize());
      dummyN.scale.set(1, d.length(), 1); dummyN.updateMatrix();
      linkMesh.setMatrixAt(q, dummyN.matrix); linkMesh.setColorAt(q, new THREE.Color(0x353c45));
    });
    for (gi = 0; gi < 12; gi++) { pulseMesh.setColorAt(gi, new THREE.Color(0xffffff)); }
    pulseMesh.count = 0;

    /* 4 · Test (rebuilt from the checkout, without the coin and the price): the screen shows a new example the AI has not seen,
       the AI's guess beside the correct answer, then a tick or a cross; a row of marks counts the files tested this round */
    var s4 = stations[3].group;
    box(s4, 1.91, 0.63, 1.32, 0, 0.65, -0.06, M.ivory, 0.12);
    box(s4, 1.96, 0.19, 1.38, 0, 0.42, -0.04, M.body, 0.04);
    box(s4, 1.02, 0.25, 0.91, -0.33, 1.04, -0.03, M.body, 0.045);
    for (var row = 0; row < 3; row++) { for (var col = 0; col < 3; col++) { box(s4, 0.19, 0.085, 0.17, -0.62 + col * 0.27, 1.21, 0.27 - row * 0.24, M.ivory, 0.022); } }
    box(s4, 0.64, 0.6, 0.52, 0.58, 1.04, -0.15, M.body, 0.045);
    box(s4, 0.48, 0.07, 0.09, 0.59, 1.37, -0.1, M.dark, 0.01);
    cyl(s4, 0.06, 0.7, -0.35, 1.55, -0.56, M.chrome);
    box(s4, 1.56, 0.9, 0.16, -0.35, 2.2, -0.56, M.body, 0.045);
    var testTex = canvasTexture(560, 304, null), testKey = "";
    /* step: 0 the new example, 1 the AI's guess, 2 the correct answer, 3 the verdict; n: files tested so far this round */
    function drawTest(cd, step, n) {
      var key = (cd ? cd.id : "-") + "|" + step + "|" + n + "|" + mode;
      if (key === testKey) { return; }
      testKey = key;
      var c = testTex.ctx, good = mode === "good", i;
      c.fillStyle = "#121b1a"; c.fillRect(0, 0, 560, 304);
      print(c, String(T.newExample || "").toUpperCase(), 22, 40, 20, "#9cae91", 600, F.mono, 300);
      for (i = 0; i < Math.min(n, 9); i++) { if (good) { tick(c, 538 - i * 24, 32, 19, C.good, 4); } else { cross(c, 538 - i * 24, 32, 17, C.bad, 4); } }
      if (cd) {
        art(c, cd, 22, 60, 236, 190, { mirror: true });
        if (step >= 1) {
          print(c, String(T.guess || "").toUpperCase(), 282, 90, 15, "#8fa092", 600, F.mono, 250);
          print(c, good ? cd.right : cd.wrong, 282, 128, 31, "#eef0e8", 400, F.serif, 186);
        }
        if (step >= 2) {
          print(c, String(T.key || "").toUpperCase(), 282, 184, 15, "#8fa092", 600, F.mono, 250);
          print(c, cd.right, 282, 222, 31, "#eef0e8", 400, F.serif, 186);
        }
        if (step >= 3) {
          c.fillStyle = good ? C.good : C.bad; c.beginPath(); c.arc(506, 160, 32, 0, TAU); c.fill();
          if (good) { tick(c, 508, 162, 40, "#0b0d10", 7); } else { cross(c, 506, 160, 38, "#0b0d10", 7); }
        }
      }
      testTex.texture.needsUpdate = true;
    }
    drawTest(null, 0, 0);
    screen(s4, 1.44, 0.78, -0.35, 2.2, -0.475, testTex);
    cyl(s4, 0.33, 0.09, 1.04, 0.39, 0.55, M.dark);

    /* 5 · AI output (rebuilt from the storefront): the screen shows the file, the AI thinks, then its answer appears in a bubble
       with a tick or a cross. Beside it the AI itself is built, one block per file */
    var s5 = stations[4].group;
    box(s5, 1.3, 0.18, 0.88, -0.32, 0.44, -0.1, M.ivory, 0.045);
    cyl(s5, 0.08, 0.62, -0.32, 0.84, -0.32, M.chrome);
    box(s5, 1.84, 1.12, 0.18, -0.32, 1.58, -0.34, M.ivory, 0.07);
    box(s5, 1.72, 1.0, 0.08, -0.32, 1.58, -0.24, M.dark, 0.04);
    var outTex = canvasTexture(896, 520, null), outKey = "";
    /* step: 0 the file, 1 to 3 the AI thinking (one to three dots), 4 the answer */
    function drawOut(cd, step) {
      var key = (cd ? cd.id : "-") + "|" + step + "|" + mode;
      if (key === outKey) { return; }
      outKey = key;
      var c = outTex.ctx, good = mode === "good", i;
      c.fillStyle = "#edece3"; c.fillRect(0, 0, 896, 520);
      c.fillStyle = "#dedfd7"; c.fillRect(0, 0, 896, 56);
      c.fillStyle = "#adaeaa"; for (i = 0; i < 3; i++) { c.beginPath(); c.arc(26 + i * 19, 28, 4, 0, TAU); c.fill(); }
      print(c, String(T.stations[4] || "").toUpperCase(), 92, 36, 18, "#5a625f", 600, F.mono, 400);
      if (!cd) { /* idle: an empty answer bubble waits for the next file */
        c.strokeStyle = "#c8cac2"; c.lineWidth = 5; c.setLineDash([18, 14]); rr(c, 258, 160, 380, 210, 34); c.stroke(); c.setLineDash([]);
        c.fillStyle = "#c8cac2"; for (i = 0; i < 3; i++) { c.beginPath(); c.arc(404 + i * 44, 265, 13, 0, TAU); c.fill(); }
        outTex.texture.needsUpdate = true; return;
      }
      print(c, String(T.rawFile || "").toUpperCase(), 34, 98, 17, "#6a7271", 600, F.mono, 360);
      art(c, cd, 32, 114, 380, 306, {});
      print(c, String(cd.label || "").toUpperCase(), 34, 460, 17, "#6a7271", 500, F.mono, 370);
      print(c, String(T.answer || "").toUpperCase(), 450, 128, 19, "#6a7271", 600, F.mono, 400);
      if (step >= 1) {
        c.fillStyle = "#ffffff"; rr(c, 446, 152, 420, 236, 30); c.fill();
        c.beginPath(); c.moveTo(478, 380); c.lineTo(436, 420); c.lineTo(520, 386); c.fill();
        c.strokeStyle = "#d3d5cd"; c.lineWidth = 2; rr(c, 446, 152, 420, 236, 30); c.stroke();
      }
      if (step >= 1 && step <= 3) {
        c.fillStyle = "#8a908c";
        for (i = 0; i < step; i++) { c.beginPath(); c.arc(612 + i * 44, 272, 13, 0, TAU); c.fill(); }
      } else if (step === 4) {
        var ans = good ? cd.right : cd.wrong, words = String(ans).split(" "), lines = [], line = "", size = 60;
        c.font = font(size, 400, F.serif);
        words.forEach(function (wd) {
          var test = line ? line + " " + wd : wd;
          if (c.measureText(test).width > 330 && line) { lines.push(line); line = wd; } else { line = test; }
        });
        lines.push(line);
        var y = 270 - (lines.length - 1) * 33 + 20;
        lines.forEach(function (ln, k) { print(c, ln, 478, y + k * 66, size, "#1d2224", 400, F.serif, 330); });
        c.fillStyle = good ? C.good : C.bad; c.beginPath(); c.arc(842, 162, 36, 0, TAU); c.fill();
        if (good) { tick(c, 844, 164, 44, "#0b0d10", 8); } else { cross(c, 842, 162, 42, "#0b0d10", 8); }
      }
      outTex.texture.needsUpdate = true;
    }
    drawOut(null, 0);
    screen(s5, 1.62, 0.94, -0.32, 1.58, -0.195, outTex);
    var aiBase = new THREE.Vector3(0.62, 0.62, 0.3);
    cyl(s5, 0.52, 0.14, aiBase.x, 0.44, aiBase.z, M.dark);
    var podMat = glowMat(0.8);
    cyl(s5, 0.44, 0.03, aiBase.x, 0.525, aiBase.z, podMat);
    var MAXB = 12, BS = 0.3, GAP = 0.34;
    var blockMat = new THREE.MeshStandardMaterial({ color: 0xffffff, metalness: 0.55, roughness: 0.3, emissive: glowCol.getHex(), emissiveIntensity: 0.2 });
    glowMats.push(blockMat);
    var blocks = new THREE.InstancedMesh(boxGeo(BS, BS, BS, 0.03), blockMat, MAXB * 2);
    blocks.castShadow = true; blocks.count = 0; blocks.userData.moving = true; s5.add(blocks);
    for (gi = 0; gi < MAXB * 2; gi++) { blocks.setColorAt(gi, new THREE.Color(0xffffff)); }
    var aiCoreMat = glowMat(0.4), aiCore = ball(s5, 0.14, aiBase.x, 1.2, aiBase.z, aiCoreMat); aiCore.userData.moving = true;
    var crooked = [], rnd = seeded(23);
    for (gi = 0; gi < MAXB; gi++) { crooked.push({ x: (rnd() - 0.5) * 0.16, z: (rnd() - 0.5) * 0.16, y: rnd() * 0.08, ry: (rnd() - 0.5) * 0.9, rz: (rnd() - 0.5) * 0.5, gone: gi % 5 === 3 }); }

    /* the "AI train-test factory" floor marking under stations 3 and 4 (station 2, annotation and QA, stands outside it) */
    var za = stations[2].base, zb = stations[3].base, zLen = za.distanceTo(zb) + 2.8, zW = 2.4;
    var zoneTex = canvasTexture(1024, Math.round(1024 * zW / zLen), function (c, w, h) {
      c.clearRect(0, 0, w, h);
      c.strokeStyle = "rgba(242,239,231,.5)"; c.lineWidth = 5; c.setLineDash([22, 16]); rr(c, 8, 8, w - 16, h - 16, 34); c.stroke(); c.setLineDash([]);
      c.fillStyle = "rgba(242,239,231,.035)"; rr(c, 8, 8, w - 16, h - 16, 34); c.fill();
      /* the words run along the far end of the zone, clear of the stations */
      c.save(); c.translate(w - 40, h / 2); c.rotate(-Math.PI / 2); c.textAlign = "center";
      print(c, String(T.zone || "").toUpperCase(), 0, 0, 25, "rgba(242,239,231,.85)", 600, F.mono, h - 70); c.restore();
    });
    var zone = new THREE.Mesh(new THREE.PlaneGeometry(zLen, zW), new THREE.MeshBasicMaterial({ map: zoneTex.texture, transparent: true, depthWrite: false, toneMapped: false }));
    zone.rotation.x = -Math.PI / 2;
    zone.rotation.z = Math.atan2(zb.z - za.z, zb.x - za.x) * -1;
    zone.position.set((za.x + zb.x) / 2 + 0.39, 0.248, (za.z + zb.z) / 2 + 0.01);
    platform.add(zone);

    /* the conveyor: a closed spline, instanced treads, rails and a light line that comes on when the system is built */
    var path = new THREE.CatmullRomCurve3([[-3.95, 0.84, 0.65], [-3.1, 0.84, -0.12], [-1.45, 0.84, -0.79], [1.32, 0.84, -0.8], [3.3, 0.84, 0.19], [3.43, 0.84, 1.21], [1.35, 0.84, 2.7], [-1.4, 0.84, 2.52], [-3.54, 0.84, 1.65]].map(function (q) { return new THREE.Vector3(q[0], q[1], q[2]); }), true, "catmullrom", 0.25);
    var belt = new THREE.Group(); platform.add(belt);
    var frameMesh = new THREE.Mesh(new THREE.TubeGeometry(path, 150, 0.35, 8, true), M.dark);
    frameMesh.scale.y = 0.3; frameMesh.position.y = 0.51; belt.add(frameMesh);
    var beltCount = 148, slats = new THREE.InstancedMesh(boxGeo(0.135, 0.065, 0.63, 0.012), M.body, beltCount);
    slats.receiveShadow = true; slats.instanceMatrix.setUsage(THREE.DynamicDrawUsage); belt.add(slats);
    var dummy = new THREE.Object3D(), pV = new THREE.Vector3(), tV = new THREE.Vector3();
    function nearest(x, z) { var best = 0, dist = Infinity; for (var i = 0; i < 600; i++) { var q = path.getPointAt(i / 600), d = (q.x - x) * (q.x - x) + (q.z - z) * (q.z - z); if (d < dist) { dist = d; best = i / 600; } } return best; }
    /* the six stops of the line, in flow order: Collect (Raw data), Label and Check (Annotation & QA), Learn (Train), Test, Answer */
    var STOP = [nearest(-3.95, 0.65), nearest(-2.25, -0.5), nearest(-1.0, -0.8), nearest(1.5, -0.75), nearest(3.35, 0.4), nearest(0.93, 2.65)];
    var STN = [0, 1, 1, 2, 3, 4], STEP = STOP[5] / 5;
    function updateBelt(off) {
      for (var i = 0; i < beltCount; i++) {
        var u = (i / beltCount + off) % 1;
        path.getPointAt(u, pV); path.getTangentAt(u, tV);
        dummy.position.copy(pV); dummy.rotation.set(0, -Math.atan2(tV.z, tV.x), 0); dummy.updateMatrix();
        slats.setMatrixAt(i, dummy.matrix);
      }
      slats.instanceMatrix.needsUpdate = true;
    }
    updateBelt(0);
    var beltLight = glowMat(0), railPts = [];
    [-1, 1].forEach(function (side) {
      var rp2 = [];
      for (var i = 0; i <= 160; i++) {
        path.getPointAt(i / 160, pV); path.getTangentAt(i / 160, tV);
        rp2.push(pV.clone().add(new THREE.Vector3(-tV.z * 0.36 * side, 0.09, tV.x * 0.36 * side)));
      }
      railPts.push(rp2);
      belt.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(rp2), 160, 0.028, 6, false), M.chrome));
    });
    var lightPts = railPts[1].map(function (q, i) { path.getTangentAt(i / 160, tV); return q.clone().add(new THREE.Vector3(-tV.z * 0.04, -0.07, tV.x * 0.04)); });
    belt.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(lightPts), 160, 0.013, 5, false), beltLight));
    for (gi = 0; gi < 16; gi++) { var pp = path.getPointAt(gi / 16); cyl(belt, 0.045, 0.43, pp.x, 0.53, pp.z, M.chrome); }
    /* data moving between the stations: a glowing packet runs through each pipe while the line moves */
    var pipes = new THREE.Group(), pipeCurves = []; platform.add(pipes);
    for (gi = 0; gi < 4; gi++) {
      var a = stations[gi].base, b = stations[gi + 1].base;
      var cv = new THREE.CatmullRomCurve3([a.clone().add(new THREE.Vector3(0.4, 0.12, 0)), a.clone().lerp(b, 0.35).add(new THREE.Vector3(0, 0.1, -0.6)), a.clone().lerp(b, 0.65).add(new THREE.Vector3(0, 0.1, -0.6)), b.clone().add(new THREE.Vector3(-0.4, 0.12, 0))]);
      pipes.add(new THREE.Mesh(new THREE.TubeGeometry(cv, 30, 0.054, 8, false), M.edge));
      pipeCurves.push(cv);
    }
    var packetMat = new THREE.MeshBasicMaterial({ color: glowCol.clone(), toneMapped: false });
    var packets = new THREE.InstancedMesh(new THREE.SphereGeometry(0.075, 12, 8), packetMat, 4);
    packets.userData.moving = true; packets.count = 0; pipes.add(packets);

    /* Annotation & QA over the belt: the label head above the Label stop, the scanner above the Check stop */
    var lp = path.getPointAt(STOP[1]).sub(stations[1].base), cp = path.getPointAt(STOP[2]).sub(stations[1].base);
    function arm(x, z) { var len = z + 0.52; box(s2, 0.16, 0.12, len, x, 2.25, z - len / 2 + 0.17, M.warm, 0.03); }
    arm(lp.x, lp.z); arm(cp.x, cp.z);
    head.position.set(lp.x, 1.98, lp.z);
    box(s2, 0.34, 0.12, 0.78, cp.x, 2.12, cp.z, M.body, 0.035);
    var scanGlow = glowMat(0.8);
    box(s2, 0.26, 0.02, 0.66, cp.x, 2.05, cp.z, scanGlow, 0.005);
    var sheetMat = new THREE.MeshBasicMaterial({ color: glowCol.clone(), transparent: true, opacity: 0.3, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false });
    var sheet = new THREE.Mesh(new THREE.PlaneGeometry(0.78, 1.3), sheetMat);
    sheet.rotation.y = Math.PI / 2; sheet.position.set(cp.x, 1.36, cp.z); sheet.visible = false; sheet.userData.moving = true; s2.add(sheet);

    /* the cards: one per project, the same raw file in both modes; each face is redrawn as the file is labelled and checked */
    var CW = 0.56, CH = 0.85, LIFT = 0.5;
    var cardObjs = cards.map(function (cd) {
      var g = new THREE.Group(); g.userData.moving = true; g.visible = false; machine.add(g);
      box(g, CW, CH, 0.04, 0, 0, 0, M.ivory, 0.024);
      var tex = canvasTexture(256, 396, null);
      var face = screen(g, CW - 0.04, CH - 0.045, 0, 0, 0.024, tex);
      face.material.side = THREE.DoubleSide;
      return { cd: cd, group: g, face: face, tex: tex, key: "", done: false, was: new THREE.Vector3(), wasVis: false, wasS: 1 };
    });
    function paint(co, st) {
      var key = st.tag + st.mark + st.stamp + (st.off ? 1 : 0) + (st.blur ? 1 : 0) + Math.round(st.box * 12);
      if (key === co.key) { return; }
      co.key = key;
      drawCard(co.tex.ctx, 256, 396, co.cd, st);
      co.tex.texture.needsUpdate = true;
    }
    /* the file the page follows gets an outline in the colour of the data */
    var rimMat = new THREE.MeshBasicMaterial({ color: glowCol.clone(), toneMapped: false, side: THREE.DoubleSide });
    var rim = new THREE.Mesh(new THREE.PlaneGeometry(CW + 0.1, CH + 0.1), rimMat);
    rim.position.z = -0.032; rim.userData.moving = true;

    /* merge the still parts per material; moving parts stay separate */
    function compact(group) {
      group.children.slice().forEach(function (ch) { if (ch.isGroup && !ch.userData.moving) { compact(ch); } });
      var buckets = new Map();
      group.children.forEach(function (ch) {
        if (!ch.isMesh || ch.isInstancedMesh || ch.userData.moving || Array.isArray(ch.material) || ch.material.map) { return; }
        var k = ch.material.uuid;
        if (!buckets.has(k)) { buckets.set(k, []); }
        buckets.get(k).push(ch);
      });
      buckets.forEach(function (list) {
        if (list.length < 2) { return; }
        var geos = list.map(function (m) { m.updateMatrix(); var g = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone(); return g.applyMatrix4(m.matrix); });
        var merged = H.merge(geos);
        geos.forEach(function (g) { g.dispose(); });
        if (!merged) { return; }
        var mesh = new THREE.Mesh(merged, list[0].material);
        mesh.castShadow = list.some(function (x) { return x.castShadow; });
        mesh.receiveShadow = list.some(function (x) { return x.receiveShadow; });
        list.forEach(function (m) { group.remove(m); if (!geometriesHas(m.geometry)) { m.geometry.dispose(); } });
        group.add(mesh);
      });
    }
    function geometriesHas(g) { var f = false; geometries.forEach(function (v) { if (v === g) { f = true; } }); return f; }
    compact(machine);
    stations.forEach(function (s) { s.group.traverse(function (o) { o.userData.station = s.index; }); });
    var pickables = stations.map(function (s) { return s.group; });

    /* camera */
    var viewDir = new THREE.Vector3(10.5, 10.8, 17).normalize(), desiredPos = new THREE.Vector3(), desiredTarget = new THREE.Vector3(0, 1, 0);
    var camMode = "overview", selected = -1, hovered = -1, marked = -1, baseDistance = 25, camAnim = true, sized = false;
    var width = 1, height = 1, lastInteraction = performance.now(), playing = true, auto = data.auto !== false;
    function setGoal() {
      if (camMode === "station" && selected >= 0) {
        desiredTarget.copy(stations[selected].group.position).add(new THREE.Vector3(0, 1.3, 0.2));
        desiredPos.copy(desiredTarget).addScaledVector(viewDir, baseDistance * (phone ? 0.6 : 0.46));
      } else {
        desiredTarget.copy(fitTarget);
        desiredPos.copy(viewDir).multiplyScalar(baseDistance).add(desiredTarget);
      }
    }
    /* the overview frames the stations and the belt at any width (the plate around them may be cut): their outline points are
       projected and the camera moves until they fit */
    var fitTarget = new THREE.Vector3(0, 0.7, 0.4), fitCam = new THREE.PerspectiveCamera(), fitP = new THREE.Vector3(), BOUNDS = [];
    stations.forEach(function (s) {
      [-1.05, 1.05].forEach(function (x) { [-0.92, 0.92].forEach(function (z) {
        BOUNDS.push(new THREE.Vector3(s.base.x + x, 0.1, s.base.z + z), new THREE.Vector3(s.base.x + x, s.base.y + s.top, s.base.z + z));
      }); });
    });
    for (gi = 0; gi < 24; gi++) { path.getPointAt(gi / 24, pV); BOUNDS.push(pV.clone().add(new THREE.Vector3(0.42, 0.9, 0.42)), pV.clone().add(new THREE.Vector3(-0.42, -0.3, -0.42))); }
    function fit() {
      fitCam.copy(camera);
      var right = new THREE.Vector3(), up = new THREE.Vector3(), mx = phone ? 0.98 : 0.95, my = phone ? 0.96 : 0.92;
      var inset = 2 * Math.min(phone ? 44 : 54, height * 0.2) / Math.max(1, height); /* room at the bottom for the page's AI meter */
      fitTarget.set(0, 0.7, 0.4);
      for (var it = 0; it < 6; it++) {
        fitCam.position.copy(viewDir).multiplyScalar(baseDistance).add(fitTarget);
        fitCam.lookAt(fitTarget); fitCam.updateMatrixWorld();
        var x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
        BOUNDS.forEach(function (b) { fitP.copy(b).project(fitCam); x0 = Math.min(x0, fitP.x); x1 = Math.max(x1, fitP.x); y0 = Math.min(y0, fitP.y); y1 = Math.max(y1, fitP.y); });
        var k = Math.max((x1 - x0) / 2 / mx, (y1 - y0) / 2 / (my * (1 - inset / 2)));
        right.setFromMatrixColumn(fitCam.matrixWorld, 0); up.setFromMatrixColumn(fitCam.matrixWorld, 1);
        var hH = Math.tan(THREE.MathUtils.degToRad(fitCam.fov / 2)) * baseDistance, hW = hH * fitCam.aspect;
        fitTarget.addScaledVector(right, (x0 + x1) / 2 * hW).addScaledVector(up, ((y0 + y1) / 2 - inset / 2) * hH);
        baseDistance *= 0.35 + 0.65 * k;
      }
    }
    function layout() {
      if (!W() || !Hh()) { return; }
      var first = !sized;
      sized = true;
      width = W(); height = Hh(); phone = width < 700;
      renderer.setSize(width, height);
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
      fit();
      setGoal();
      camAnim = true;
      if (first) { camera.position.copy(desiredPos); orbit.target.copy(desiredTarget); orbit.update(0); camAnim = false; }
    }
    layout();
    camera.position.copy(desiredPos); orbit.target.copy(desiredTarget); orbit.update(0);
    orbit.onStart = function () { camAnim = false; lastInteraction = performance.now(); };
    orbit.onEnd = function () { lastInteraction = performance.now(); };
    var ro = new ResizeObserver(function () { layout(); kick(); });
    ro.observe(root);
    cleanups.push(function () { ro.disconnect(); });

    /* hover, tap and click on the stations */
    var raycaster = new THREE.Raycaster(), pointer = new THREE.Vector2(), down = null;
    function hit(e) {
      var r = canvas.getBoundingClientRect();
      pointer.set((e.clientX - r.left) / r.width * 2 - 1, -(e.clientY - r.top) / r.height * 2 + 1);
      raycaster.setFromCamera(pointer, camera);
      var hits = raycaster.intersectObjects(pickables, true);
      return hits.length ? hits[0].object.userData.station : -1;
    }
    listen(canvas, "pointermove", function (e) {
      if (orbit.dragging) { return; }
      var i = hit(e), r = root.getBoundingClientRect();
      if (i !== hovered) { hovered = i; kick(); }
      canvas.style.cursor = i >= 0 ? "pointer" : (orbit.rotate ? "grab" : "default");
      if (hooks.onHover) { hooks.onHover(i, e.clientX - r.left, e.clientY - r.top); }
    });
    listen(canvas, "pointerleave", function () { hovered = -1; if (hooks.onHover) { hooks.onHover(-1); } });
    listen(canvas, "pointerdown", function (e) { down = { x: e.clientX, y: e.clientY }; });
    listen(canvas, "pointerup", function (e) {
      if (!down || Math.abs(e.clientX - down.x) + Math.abs(e.clientY - down.y) > 6) { down = null; return; }
      down = null;
      var i = hit(e);
      if (i < 0) { return; }
      focus(i);
      if (hooks.onStation) { hooks.onStation(i); }
    });

    /* rendering only while at least a third of the scene is on screen and the tab is visible */
    var inView = false, last = performance.now();
    var io = new IntersectionObserver(function (en) { inView = en[en.length - 1].intersectionRatio >= 0.33; kick(); }, { threshold: [0, 0.33, 0.6, 1] });
    io.observe(root);
    cleanups.push(function () { io.disconnect(); });
    listen(document, "visibilitychange", function () { kick(); });
    listen(canvas, "webglcontextlost", function (e) { e.preventDefault(); fail(new Error("WebGL context lost")); });
    function active() { return !dead && inView && !document.hidden; }
    function kick() { if (!raf && active()) { last = performance.now(); raf = requestAnimationFrame(frame); } }

    /* the story: the line works in beats. In every beat it moves each file one stop on (MOVE seconds), then every station works on
       the file in front of it. One file leaves the inbox per beat; each file that reaches the end adds one block to the AI. With good
       data one file per round is caught at Check: it goes back to Label and is fixed while the files behind it wait one beat. */
    var BEAT = 2.1, MOVE = 0.55, PRE = 0.6, HOLD = 1.3;
    var sim = 0, introT = -1, built = 0, complete = false, completeAt = 0, round = 0, roundStart = PRE, readySent = false;
    var placed = [], leaving = [], plan = null, spotJ = 0, curBeat = -9, occ = [], arr = [], learned = 0, learnB = -1, act = {};
    var tmp = new THREE.Vector3(), tmp2 = new THREE.Vector3(), aiWorld = new THREE.Vector3(), spotAt = new THREE.Vector3(), spotTop = new THREE.Vector3();
    var off = new THREE.Color(0x1a1e24), white = new THREE.Color(0xffffff), colTmp = new THREE.Color(), dimLink = new THREE.Color(0x353c45), dimNode = new THREE.Color(0x4a535e);
    var beltAt = 0, trackKey = "", spotPin = { x: 0, y: 0, ty: 0, on: false }, spotShow = false, hitN = {};
    function builtSign() { if (hooks.onBuilt) { hooks.onBuilt(built, N, mode); } }
    function makePlan() {
      var shift = N ? (round * 2) % N : 0, order = [], fix = mode === "good" && N ? (round >> 1) % N : -1, end = 0;
      for (var j = 0; j < N; j++) { order.push((j + shift) % N); }
      plan = { order: order, fix: fix, b0: fix + 2 };
      for (j = 0; j < N; j++) { end = Math.max(end, j + 6 + (fix < 0 ? 0 : j === fix ? 2 : j > fix + 1 ? 1 : 0)); }
      plan.end = end; /* the beat in which the last file flies into the AI */
    }
    /* where file j (in entry order) is in beat b: below 0 waiting in the inbox (-1 is next), 0 to 5 at a stop, 6 or more done */
    function stopOf(j, b) {
      var f = plan.fix;
      if (f < 0 || b <= plan.b0) { return b - j; }
      if (j === f) { return b === plan.b0 + 1 ? 1 : b - j - 2; }
      return j > f + 1 ? b - j - 1 : b - j;
    }
    function setSpot(j) {
      spotJ = j;
      if (hooks.onCard && plan.order.length) { hooks.onCard(plan.order[j]); }
    }
    /* a new round: the AI comes apart, every file goes back to the inbox */
    function restart() {
      placed.forEach(function (b) { b.out = sim; leaving.push(b); });
      placed = []; built = 0; complete = false;
      makePlan();
      cardObjs.forEach(function (co) { co.wasVis = co.group.visible; co.was.copy(co.group.position); co.wasS = co.group.scale.x; co.done = false; });
      roundStart = sim + PRE; curBeat = -9; learned = 0; learnB = -1; trackKey = "";
      links.forEach(function (lk) { lk.w = 0; });
      drawTest(null, 0, 0); drawOut(null, 0); drawCurve(0.03);
      if (rawHi !== -1) { rawHi = -1; rawTex.redraw(); }
      setSpot(0);
      builtSign();
    }
    function setModeInt(m) {
      if (m === mode) { return; }
      mode = m;
      badge.redraw(); rawTex.redraw();
      restart();
    }
    function newRound() {
      round++;
      if (auto) { setModeInt(mode === "good" ? "bad" : "good"); if (hooks.onMode) { hooks.onMode(mode); } }
      else { restart(); }
    }
    function completeCard() {
      if (built >= MAXB) { return; }
      placed.push({ slot: built, t: sim, out: -1, mode: mode });
      built++;
      if (built >= N) { complete = true; completeAt = sim; }
      builtSign();
    }
    /* how a file looks at stop s of beat b; p is the progress of the work there (0 to 1), or -1 while the line moves */
    function cardLook(j, b, s, p) {
      var bad = mode === "bad", fx = plan.fix === j, b0 = plan.b0, st = { tag: "none", box: 0, off: bad, blur: false, mark: "", stamp: "" };
      if (s <= 0) { return st; }
      if (s === 1 && !(fx && b === b0 + 1)) {
        if (p < 0) { return st; }
        st.box = clamp((p - 0.1) / 0.5, 0, 1); st.blur = bad && p > 0.1;
        if (p >= 0.66) { st.tag = bad ? "bad" : fx ? "wrong" : "good"; }
        return st;
      }
      if (fx && !bad && b <= b0 + 1) {
        st.box = 1; st.tag = "wrong";
        if (s === 2) { if (p >= 0.72) { st.mark = "fix"; } return st; }
        st.mark = "fix";
        if (p >= 0.1) { st.box = clamp((p - 0.1) / 0.5, 0, 1); }
        if (p >= 0.66) { st.tag = "good"; st.mark = ""; }
        return st;
      }
      st.tag = bad ? "bad" : "good"; st.box = 1; st.blur = bad;
      if (s === 2 && p < (bad ? 0.35 : 0.72)) { return st; }
      if (bad) { st.mark = "cross"; st.stamp = "no"; } else { st.mark = "check"; st.stamp = "ok"; }
      return st;
    }
    function slot(q, out) { return out.set(0.03 * (q % 2), 2.305 + CH / 2 + q * 0.018, 0.27 - q * 0.075).add(stations[0].group.position); }
    function atStop(s, out) { path.getPointAt(STOP[s], out); out.y += LIFT; return out; }
    /* the start of a beat: which file is at each stop, and whether it just arrived there (a file waiting in place does no work) */
    function beatStart(b) {
      curBeat = b;
      for (var s = 0; s < 6; s++) { occ[s] = -1; arr[s] = false; }
      if (b < 0) { return; }
      for (var j = 0; j < N; j++) {
        var s1 = stopOf(j, b);
        if (s1 >= 0 && s1 <= 5) { occ[s1] = j; arr[s1] = stopOf(j, b - 1) !== s1; }
      }
      /* the links the file at Learn will use: the same pattern with good data, a random scatter with bad data */
      var rnd = seeded(b * 7 + round * 131 + 3);
      act = {}; hitN = {};
      links.forEach(function (lk, k) { if (mode === "good" ? lk.pat : rnd() < 0.32) { act[k] = true; hitN[lk.a] = true; hitN[lk.b] = true; } });
    }
    /* the network in one frame; p is the progress of the work at Learn (0 to 1), or -1 when no file is there */
    function win(p, a, b) { return p < a || p > b ? 0 : Math.sin(Math.PI * (p - a) / (b - a)); }
    function netFrame(p, t) {
      var good = mode === "good", fl = good ? 1 : 0.55 + 0.45 * Math.abs(Math.sin(t * 9.1) * Math.sin(t * 3.7)), np = 0;
      var base = good ? 0.16 + 0.3 * learned / Math.max(1, N) : 0.14;
      nodeP.forEach(function (n, q) {
        var a = 0;
        if (p >= 0 && hitN[q]) { a = n.l === 0 ? win(p, 0.2, 0.42) : n.l === 1 ? win(p, 0.44, 0.7) : win(p, 0.72, 1); }
        colTmp.copy(dimNode).lerp(glowCol, Math.min(1, (base + a * 0.9) * fl));
        if (a > 0.6) { colTmp.lerp(white, a - 0.6); }
        nodeMesh.setColorAt(q, colTmp);
      });
      links.forEach(function (lk, k) {
        var on = 0;
        if (p >= 0 && act[k]) {
          var f = lk.l === 0 ? (p - 0.25) / 0.22 : (p - 0.5) / 0.22;
          if (f >= 0 && f <= 1) {
            on = 1;
            if (np < 11) {
              dummyN.position.copy(nodeP[lk.a].p).lerp(nodeP[lk.b].p, f); dummyN.rotation.set(0, 0, 0); dummyN.scale.setScalar(1); dummyN.updateMatrix();
              pulseMesh.setMatrixAt(np++, dummyN.matrix);
            }
          } else if (f > 1) { on = Math.max(0, 1 - (f - 1) * 1.5); }
        }
        colTmp.copy(dimLink).lerp(glowCol, Math.min(1, (0.06 + lk.w * 0.7 + on * 0.7) * fl));
        linkMesh.setColorAt(k, colTmp);
      });
      /* the tag of the file flies up into the first column */
      if (p >= 0 && p < 0.25) {
        atStop(3, tmp2); tmp2.y += CH / 2; tmp2.sub(stations[2].group.position);
        var f2 = ease(p / 0.25);
        dummyN.position.copy(tmp2).lerp(nodeP[1].p, f2); dummyN.position.y += Math.sin(f2 * Math.PI) * 0.45;
        dummyN.rotation.set(0, 0, 0); dummyN.scale.setScalar(1.8); dummyN.updateMatrix();
        pulseMesh.setMatrixAt(np++, dummyN.matrix);
      }
      colTmp.copy(glowCol).lerp(white, 0.35);
      for (var q = 0; q < np; q++) { pulseMesh.setColorAt(q, colTmp); }
      pulseMesh.count = np;
      pulseMesh.instanceMatrix.needsUpdate = true;
      if (pulseMesh.instanceColor) { pulseMesh.instanceColor.needsUpdate = true; }
      nodeMesh.instanceColor.needsUpdate = true; linkMesh.instanceColor.needsUpdate = true;
    }
    function blockPose(b, o) {
      var layer = Math.floor(b.slot / 4), k = b.slot % 4, cr = crooked[b.slot], bad = b.mode === "bad";
      var g = bad ? GAP * 1.18 : GAP;
      o.position.set(aiBase.x + ((k % 2) - 0.5) * g, aiBase.y + BS / 2 + layer * (bad ? GAP * 1.12 : GAP), aiBase.z + (Math.floor(k / 2) - 0.5) * g);
      o.rotation.set(0, 0, 0);
      if (bad) { o.position.x += cr.x; o.position.z += cr.z; o.position.y += cr.y; o.rotation.y = cr.ry; o.rotation.z = cr.rz; }
      var dt = sim - b.t, s = 1;
      if (dt < 0.5) {
        var e = bad ? ease(dt / 0.5) : easeBack(dt / 0.5);
        o.position.y += (1 - e) * 0.75;
        if (bad) { o.rotation.z += Math.sin(dt * 18) * 0.25 * (1 - dt / 0.5); }
      }
      if (bad && dt >= 0.5) { o.rotation.z += Math.sin(sim * 2.2 + b.slot) * 0.04; }
      if (b.out >= 0) {
        var dl = sim - b.out;
        tmp2.set(o.position.x - aiBase.x, 0.6, o.position.z - aiBase.z).normalize();
        o.position.addScaledVector(tmp2, dl * 1.6);
        o.rotation.x += dl * 6; o.rotation.y += dl * 4;
        s = Math.max(0.001, 1 - dl / 0.6);
      }
      o.scale.setScalar(s);
      o.updateMatrix();
    }

    function focus(i) {
      if (i < 0 || i >= stations.length) { return; }
      selected = i; camMode = "station"; lastInteraction = performance.now(); setGoal(); camAnim = true; kick();
    }
    function overview() { camMode = "overview"; selected = -1; lastInteraction = performance.now(); setGoal(); camAnim = true; kick(); }

    var corner = new THREE.Vector3(), pins = stations.map(function () { return { x: 0, y: 0, on: false }; });
    function placeBox(i) {
      if (i < 0) { bbEl.hidden = true; return; }
      var s = stations[i].group, minX = 1e9, minY = 1e9, maxX = -1e9, maxY = -1e9;
      s.updateMatrixWorld();
      for (var k = 0; k < 8; k++) {
        corner.set(k & 1 ? 1.05 : -1.05, k & 2 ? stations[i].top : 0.02, k & 4 ? 0.92 : -0.92).applyMatrix4(s.matrixWorld).project(camera);
        var x = (corner.x * 0.5 + 0.5) * width, y = (-corner.y * 0.5 + 0.5) * height;
        minX = Math.min(minX, x); maxX = Math.max(maxX, x); minY = Math.min(minY, y); maxY = Math.max(maxY, y);
      }
      minX = Math.max(4, minX); minY = Math.max(4, minY); maxX = Math.min(width - 4, maxX); maxY = Math.min(height - 4, maxY);
      bbEl.hidden = false;
      bbEl.style.cssText = "left:" + minX.toFixed(1) + "px;top:" + minY.toFixed(1) + "px;width:" + (maxX - minX).toFixed(1) + "px;height:" + (maxY - minY).toFixed(1) + "px";
    }

    var frames = 0, measure = 0;
    function frame(now) {
      raf = 0;
      if (!active()) { return; }
      raf = requestAnimationFrame(frame);
      var dt = Math.max(0, Math.min((now - last) / 1000, 0.045));
      last = now;
      var smooth = 1 - Math.exp(-dt * 5);

      /* the system builds itself once: the plate slides in, the stations drop and lock in flow order, the belt lights up */
      if (introT < 3.1) {
        introT = Math.max(0, introT) + dt;
        platform.position.x = -14 * (1 - ease(introT / 0.9));
        stations.forEach(function (s, i) {
          var t0 = 0.7 + i * 0.3, k = clamp((introT - t0) / 0.55, 0, 1);
          s.group.position.copy(s.base); s.group.position.y += 4.2 * (1 - easeBack(k));
          s.group.visible = introT > t0 - 0.05;
        });
        beltLight.emissiveIntensity = 1.4 * clamp((introT - 2.4) / 0.5, 0, 1);
        stripMat.emissiveIntensity = beltLight.emissiveIntensity;
      }
      var running = introT >= 3.1;
      if (running && playing) { sim += dt; }

      /* the light takes the colour of the data */
      glowCol.lerp(mode === "good" ? cGood : cBad, 1 - Math.exp(-dt * 3));
      glowMats.forEach(function (m) { m.color.copy(glowCol); m.emissive.copy(glowCol); });
      blockMat.color.set(0xffffff);
      var t = sim, good = mode === "good", busy = [false, false, false, false, false];
      var rt = sim - roundStart, b = -1, moving = false, mv = 1, p = -1;
      sheetMat.color.copy(glowCol); rimMat.color.copy(glowCol); packetMat.color.copy(glowCol);

      /* the line: every file moves one stop on, then each station works on the file in front of it */
      if (running) {
        aiWorld.copy(stations[4].group.position).add(tmp.set(aiBase.x, aiBase.y + 0.4, aiBase.z));
        b = rt < 0 ? -1 : Math.floor(rt / BEAT);
        var ft = rt < 0 ? 0 : rt - b * BEAT;
        moving = rt >= 0 && ft < MOVE; mv = moving ? ease(ft / MOVE) : 1; p = rt >= 0 && !moving ? (ft - MOVE) / (BEAT - MOVE) : -1;
        if (b !== curBeat) { beatStart(b); }
        for (var s0 = 0; s0 < 6; s0++) { if (occ[s0] >= 0 && arr[s0] && p >= 0) { busy[STN[s0]] = true; } }
        /* when the followed file is done, follow the least advanced file on the line (or the next one in the inbox) */
        if (b >= 0 && p >= 0 && stopOf(spotJ, b) >= 6) {
          var best = -1, bs = 99, nx = -1, ns = -99;
          for (var j0 = 0; j0 < N; j0++) {
            var q0 = stopOf(j0, b);
            if (q0 >= 0 && q0 < 6 && q0 < bs) { bs = q0; best = j0; }
            if (q0 < 0 && q0 > ns) { ns = q0; nx = j0; }
          }
          if (best < 0) { best = nx; }
          if (best >= 0) { setSpot(best); }
        }
        var spotS = -1, spotLook = null, spotWork = false, fixingAny = false;
        for (var j = 0; j < N; j++) {
          var co = cardObjs[plan.order[j]], g = co.group, sc = 1, vis = true, s = -1, sp = -1, here = false, look;
          g.rotation.set(0, 0.18, 0);
          if (rt < 0) {
            /* between rounds: the files still on the line shrink away, then every file pops back into the inbox */
            var hh = PRE / 2;
            if (co.wasVis && rt < -hh) { g.position.copy(co.was); sc = co.wasS * (-rt - hh) / hh; }
            else { slot(j, g.position); sc = ease((rt + hh) / hh); }
            look = cardLook(j, 0, -1, -1);
          } else {
            s = stopOf(j, b); sp = stopOf(j, b - 1); here = sp !== s;
            if (s < 0) {
              slot(-s - 1, g.position);
              if (moving && here) { slot(-sp - 1, tmp); tmp.lerp(g.position, mv); g.position.copy(tmp); }
            } else if (s <= 5) {
              atStop(s, g.position);
              if (moving && here) {
                if (sp < 0) {
                  slot(-sp - 1, tmp); tmp.lerp(g.position, mv); tmp.y += Math.sin(mv * Math.PI) * 0.35; g.position.copy(tmp);
                  g.rotation.z = Math.sin(mv * Math.PI) * -0.15;
                } else {
                  /* forward along the belt; the file sent back from Check lifts over the next one on its way back to Label */
                  path.getPointAt(STOP[sp] + (STOP[s] - STOP[sp]) * mv, g.position);
                  g.position.y += LIFT + (sp > s ? Math.sin(mv * Math.PI) * 1.05 : 0);
                }
              }
            } else if (s === 6 && sp === 5 && moving) {
              /* the answered file becomes one block of the AI */
              atStop(5, tmp); g.position.copy(tmp).lerp(aiWorld, mv); g.position.y += Math.sin(mv * Math.PI) * 0.6;
              sc = Math.max(0.05, 1 - mv * 0.92); g.rotation.y = 0.18 + mv * 2.4;
            } else {
              vis = false;
              if (!co.done) { co.done = true; completeCard(); }
            }
            look = cardLook(j, b, Math.min(s, 6), here ? p : (s >= 0 ? 1 : -1));
          }
          if (look.mark === "fix") { fixingAny = true; }
          if (j === spotJ) {
            sc *= 1.12;
            if (rim.parent !== g) { g.add(rim); }
            spotS = rt < 0 ? -1 : s; spotLook = look; spotWork = s >= 0 && s <= 5 && here && p >= 0;
            spotAt.copy(g.position); spotAt.y -= CH / 2 * sc + 0.06;
            spotTop.copy(g.position); spotTop.y += CH / 2 * sc + 0.06;
          }
          g.visible = vis;
          g.scale.setScalar(Math.max(0.001, sc));
          if (vis) { paint(co, look); co.face.material.color.setScalar(j === spotJ ? 1 : 0.6); }
        }
        spotShow = !!spotLook && spotS < 6;
        /* what the page shows: the followed file, its stop, whether a station is working on it, and which stations are busy */
        var sb = spotS < 0 ? -1 : spotS > 5 ? 6 : spotS, fixSt = 0;
        if (plan.fix === spotJ && spotLook) { fixSt = spotLook.mark === "fix" ? 1 : (b > plan.b0 + 1 || (b === plan.b0 + 1 && p >= 0.66)) ? 2 : 0; }
        var tk = [plan.order[spotJ], sb, spotWork ? 1 : 0, busy.join(), spotLook ? spotLook.tag + spotLook.mark : "", fixSt, fixingAny ? 1 : 0, mode].join("|");
        if (tk !== trackKey) {
          trackKey = tk;
          if (hooks.onTrack) { hooks.onTrack({ card: plan.order[spotJ], stop: sb, work: spotWork, dur: BEAT - MOVE, busy: busy.slice(), tag: spotLook ? spotLook.tag : "none", mark: spotLook ? spotLook.mark : "", fix: fixSt, fixing: fixingAny, mode: mode }); }
        }
        if (complete && sim - completeAt > HOLD) { newRound(); }

        /* 1 · Collect: the screen lights up the kind of file being collected */
        var hi = -1;
        if (occ[0] >= 0 && arr[0] && p >= 0) { var ty = TYPE[cards[plan.order[occ[0]]].art]; hi = ty === undefined ? 0 : ty; }
        if (hi !== rawHi) { rawHi = hi; rawTex.redraw(); }

        /* 2 · Label: the head comes down and draws the box; Check: the scanner sweeps the file while the lights come on one by one.
           With bad data the head rushes, the scanner stays off and the lights stay dark; amber while a file is sent back */
        var pL = occ[1] >= 0 && arr[1] ? p : -1, pC = occ[2] >= 0 && arr[2] ? p : -1, sx = clamp((pC - 0.05) / 0.62, 0, 1);
        head.position.y = 1.98 - (pL >= 0 ? Math.sin(Math.PI * clamp(pL / 0.72, 0, 1)) : 0) * 0.18;
        head.position.x = lp.x + (pL >= 0.1 && pL < 0.62 ? Math.sin(pL * (good ? 24 : 52)) * (good ? 0.05 : 0.12) : Math.sin(t * 1.3) * 0.02);
        beam.visible = pL >= 0.1 && pL < 0.62;
        var scan = good && pC >= 0 && pC < 0.72;
        sheet.visible = scan;
        if (scan) { sheet.position.x = cp.x - 0.42 + 0.84 * sx; sheetMat.opacity = 0.2 + 0.12 * Math.abs(Math.sin(t * 14)); }
        scanGlow.emissiveIntensity = good ? (scan ? 2.4 : 0.7) : 0.04;
        for (var li = 0; li < L; li++) {
          if (!good) { colTmp.copy(off); }
          else if (fixingAny) { colTmp.copy(cFix).multiplyScalar(0.8 + 0.6 * Math.abs(Math.sin(t * 9))); }
          else if (pC >= 0) {
            var lit = clamp(sx * L - li, 0, 1);
            colTmp.copy(off).lerp(glowCol, 0.15 + 0.85 * lit);
            if (lit > 0 && lit < 1) { colTmp.lerp(white, 0.5); }
          } else { colTmp.copy(off).lerp(glowCol, 0.75); }
          qaLights.setColorAt(li, colTmp);
        }
        qaLights.instanceColor.needsUpdate = true;

        /* 3 · Learn: the tag flies into the network as a packet and pulses run through the links */
        var pN = occ[3] >= 0 && arr[3] ? p : -1;
        netFrame(pN, t);
        if (pN >= 0.85 && learnB !== b) {
          learnB = b; learned++;
          links.forEach(function (lk, k) {
            if (good) { lk.w = lk.pat ? Math.min(1, lk.w + 1.2 / Math.max(1, N)) : lk.w * 0.8; }
            else { lk.w = act[k] ? Math.min(1, lk.w + 0.4) : lk.w * 0.7; }
          });
          drawCurve(Math.max(0.03, learned / Math.max(1, N)));
        }

        /* 4 · Test: the new example, the AI's guess, the correct answer, then the verdict */
        if (occ[4] >= 0 && arr[4] && p >= 0) {
          var tested = 0;
          for (var j2 = 0; j2 < N; j2++) { if (stopOf(j2, b) > 4) { tested++; } }
          drawTest(cards[plan.order[occ[4]]], p < 0.22 ? 0 : p < 0.45 ? 1 : p < 0.68 ? 2 : 3, tested + (p >= 0.68 ? 1 : 0));
        }

        /* 5 · Answer: the file, the AI thinking, then its answer */
        if (occ[5] >= 0 && arr[5] && p >= 0) {
          drawOut(cards[plan.order[occ[5]]], p < 0.22 ? 0 : p < 0.62 ? 1 + Math.floor((p - 0.22) / 0.134) % 3 : 4);
        }

        /* packets of data run through the pipes while the line moves */
        packets.count = moving ? 4 : 0;
        if (moving) {
          for (var k3 = 0; k3 < 4; k3++) {
            pipeCurves[k3].getPointAt(mv, dummy.position); dummy.rotation.set(0, 0, 0); dummy.scale.setScalar(1); dummy.updateMatrix();
            packets.setMatrixAt(k3, dummy.matrix);
          }
          packets.instanceMatrix.needsUpdate = true;
        }
      }

      /* a station glows while it works on a file, and brightly when it is hovered or selected */
      stations.forEach(function (st, i) {
        var on = hovered === i || marked === i || (camMode === "station" && selected === i);
        st.glow.emissiveIntensity = THREE.MathUtils.lerp(st.glow.emissiveIntensity, on ? 3.2 : (running ? (busy[i] ? 1.6 : 0.45) : 0.3), smooth);
      });

      /* station 5: the AI, one block per card */
      var n = 0, k2;
      leaving = leaving.filter(function (b) { return sim - b.out < 0.6; });
      placed.concat(leaving).forEach(function (b) {
        if (n >= MAXB * 2) { return; }
        if (b.mode === "bad" && crooked[b.slot].gone && b.out < 0 && sim - b.t > 0.5) { dummy.scale.setScalar(0.001); }
        blockPose(b, dummy);
        if (b.mode === "bad" && crooked[b.slot].gone && b.out < 0) { dummy.scale.setScalar(0.62); dummy.updateMatrix(); }
        blocks.setMatrixAt(n, dummy.matrix);
        colTmp.set(b.mode === "good" ? 0xe7efe9 : 0x9b8f92);
        blocks.setColorAt(n, colTmp);
        n++;
      });
      blocks.count = n;
      blocks.instanceMatrix.needsUpdate = true;
      if (blocks.instanceColor) { blocks.instanceColor.needsUpdate = true; }
      var share = N ? built / N : 0, pulseC = complete ? 0.5 + 0.5 * Math.sin((sim - completeAt) * 6) : 0;
      blockMat.emissiveIntensity = good ? 0.06 + 0.4 * share + pulseC * 0.5 : Math.max(0.02, 0.3 * (1 - share)) * (0.6 + 0.4 * Math.abs(Math.sin(t * 5.7)));
      aiCoreMat.emissiveIntensity = good ? 0.2 + 1.4 * share + pulseC * 1.6 : Math.max(0.05, 0.6 * (1 - share)) * Math.abs(Math.sin(t * 8.3));
      k2 = Math.ceil(Math.max(1, built) / 4);
      aiCore.position.y += ((aiBase.y + k2 * GAP + 0.2) - aiCore.position.y) * smooth;
      podMat.emissiveIntensity = 0.4 + share;

      /* the belt treads move with the line: one stop per beat, only while the line moves */
      var beltOff = running && rt >= 0 ? (b + (moving ? mv : 1)) * STEP : beltAt;
      if (Math.abs(beltOff - beltAt) > 1e-5) { updateBelt(beltOff); beltAt = beltOff; }

      /* camera */
      if (camMode === "station" && camAnim) { setGoal(); }
      if (camAnim && !orbit.dragging) {
        var sp = 1 - Math.exp(-dt * 3);
        camera.position.lerp(desiredPos, sp); orbit.target.lerp(desiredTarget, sp);
        if (camera.position.distanceTo(desiredPos) < 0.015 && orbit.target.distanceTo(desiredTarget) < 0.015) { camAnim = false; }
      }
      orbit.autoRotate = playing && !orbit.dragging && !camAnim && camMode === "overview" && now - lastInteraction > 6500;
      orbit.update(dt);
      var hl = hovered >= 0 ? hovered : marked >= 0 ? marked : camMode === "station" ? selected : -1;
      placeBox(hl);
      if (hooks.onPins && running) {
        for (var pi = 0; pi < stations.length; pi++) {
          var sp2 = stations[pi], pin = pins[pi];
          corner.copy(sp2.group.position); corner.y += sp2.top + 0.2; corner.project(camera);
          pin.x = (corner.x * 0.5 + 0.5) * width; pin.y = (-corner.y * 0.5 + 0.5) * height;
          pin.on = corner.z < 1 && pin.x > 16 && pin.x < width - 16 && pin.y > 4 && pin.y < height - 30;
          pin.y = Math.max(pin.y, 38); /* the pin hangs above its point: keep it inside the scene */
        }
        /* the chip of the followed file: y is just under the file, ty just over it (the page picks the side that is free) */
        if (spotShow) {
          tmp2.copy(spotTop).project(camera); spotPin.ty = (-tmp2.y * 0.5 + 0.5) * height;
          tmp2.copy(spotAt).project(camera);
          spotPin.x = (tmp2.x * 0.5 + 0.5) * width; spotPin.y = (-tmp2.y * 0.5 + 0.5) * height;
          spotPin.on = tmp2.z < 1 && spotPin.x > 10 && spotPin.x < width - 10 && spotPin.y > 10 && spotPin.y < height - 10;
        } else { spotPin.on = false; }
        hooks.onPins(pins, spotPin);
      }
      renderer.render(scene, camera);
      if (!readySent && sized) { readySent = true; if (hooks.onReady) { hooks.onReady(); } }
      /* on slow devices only the resolution drops */
      if (playing) {
        frames++; measure += dt;
        if (measure > 4) { if (frames / measure < 43 && pixelRatio > 1) { pixelRatio = Math.max(1, pixelRatio - 0.25); renderer.setPixelRatio(pixelRatio); } frames = 0; measure = 0; }
      }
    }
    restart();
    renderer.compile(scene, camera);
    kick();

    return {
      setMode: function (m, user) { if (user) { auto = false; } setModeInt(m === "bad" ? "bad" : "good"); kick(); },
      play: function () { playing = true; kick(); },
      pause: function () { playing = false; },
      overview: overview,
      focus: focus,
      mark: function (i) { marked = i == null ? -1 : i; kick(); },
      current: function () { return plan.order[spotJ]; },
      info: function () { return { calls: renderer.info.render.calls, triangles: renderer.info.render.triangles, pixelRatio: renderer.getPixelRatio(), mode: mode, built: built, sim: sim, running: introT >= 3.1, auto: auto, beat: curBeat, rt: sim - roundStart, spot: plan.order[spotJ], stops: plan.order.map(function (c, j) { return stopOf(j, curBeat); }) }; },
      destroy: destroy
    };
  }
}

window.SanjidFactory = { mount: mount };
})();
