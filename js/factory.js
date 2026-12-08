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
    function corners(c, x, y, w, h, color, len, lw) {
      c.strokeStyle = color; c.lineWidth = lw; c.lineCap = "square";
      c.beginPath();
      c.moveTo(x, y + len); c.lineTo(x, y); c.lineTo(x + len, y);
      c.moveTo(x + w - len, y); c.lineTo(x + w, y); c.lineTo(x + w, y + len);
      c.moveTo(x + w, y + h - len); c.lineTo(x + w, y + h); c.lineTo(x + w - len, y + h);
      c.moveTo(x + len, y + h); c.lineTo(x, y + h); c.lineTo(x, y + h - len);
      c.stroke();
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
    function ink(state) { return state === "good" ? C.good : state === "bad" ? C.bad : state === "fix" ? C.fix : C.fa; }
    function drawCard(c, w, h, cd, state) {
      c.fillStyle = "#0d1014"; rr(c, 0, 0, w, h, 18); c.fill();
      c.strokeStyle = "#2a2f36"; c.lineWidth = 2; rr(c, 1, 1, w - 2, h - 2, 17); c.stroke();
      var s = art(c, cd, 14, 14, 228, 184, { blur: state === "bad" });
      if (state !== "raw") {
        var col = ink(state);
        if (state === "bad") { corners(c, s.x + s.w * 0.34, s.y + s.h * 0.3, s.w * 1.05, s.h * 0.95, col, 14, 4); }
        else { corners(c, s.x - 3, s.y - 3, s.w + 6, s.h + 6, col, 14, 4); }
      }
      print(c, (T.labelWord || "").toUpperCase(), 16, 232, 15, C.fa, 500);
      if (state === "raw") {
        c.strokeStyle = C.fa; c.lineWidth = 2; c.setLineDash([7, 6]); rr(c, 14, 248, 228, 56, 14); c.stroke(); c.setLineDash([]);
        c.textAlign = "center"; print(c, (T.noLabel || "").toUpperCase(), 128, 284, 20, C.fa, 500, F.mono, 200); c.textAlign = "left";
      } else {
        var txt = state === "good" ? cd.good : cd.bad;
        c.fillStyle = ink(state); rr(c, 14, 248, 228, 56, 14); c.fill();
        print(c, txt, 30, 284, 20, "#0b0d10", 600, F.mono, 160);
        if (state === "good") { tick(c, 216, 276, 26, "#0b0d10", 4); } else if (state === "bad") { cross(c, 216, 276, 26, "#0b0d10", 4); }
        else {
          c.strokeStyle = "#0b0d10"; c.lineWidth = 3.5; c.beginPath(); c.arc(216, 276, 10, 0.4, TAU - 0.6); c.stroke();
          c.beginPath(); c.moveTo(222, 263); c.lineTo(226, 270); c.lineTo(219, 272); c.stroke();
          print(c, (T.sentBack || "").toUpperCase(), 140, 232, 15, C.fix, 600, F.mono, 100);
        }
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
    var TOP = [2.75, 2.95, 2.85, 2.45, 2.0];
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

    /* 1 · Raw data (rebuilt from the cabinet): unlabeled files wait on the screen and drop out of the hopper */
    var s1 = stations[0].group;
    box(s1, 1.75, 1.77, 1.02, 0, 1.24, -0.13, M.body, 0.12);
    box(s1, 1.58, 0.13, 1.09, 0, 2.16, -0.13, M.ivory, 0.04);
    box(s1, 1.47, 1.38, 0.055, 0, 1.31, 0.405, M.dark, 0.025);
    var rawTex = canvasTexture(480, 460, function (c, w, h) {
      c.fillStyle = "#161b21"; c.fillRect(0, 0, w, h);
      print(c, String(T.stations[0] || "").toUpperCase(), 30, 52, 26, "#e8e6dd", 600, F.mono, 420);
      (T.types || []).forEach(function (t, i) {
        var y = 84 + i * 90;
        c.fillStyle = "#222932"; rr(c, 22, y, 436, 74, 10); c.fill();
        c.fillStyle = "#3a434e"; rr(c, 38, y + 17, 40, 40, 8); c.fill();
        print(c, t, 96, y + 46, 24, "#e6e4dc", 500, F.sans, 170);
        c.strokeStyle = C.fa; c.lineWidth = 2; c.setLineDash([6, 5]); rr(c, 280, y + 19, 160, 36, 18); c.stroke(); c.setLineDash([]);
        c.textAlign = "center"; print(c, String(T.noLabel || "").toUpperCase(), 360, y + 43, 15, C.fa, 500, F.mono, 140); c.textAlign = "left";
      });
    });
    screen(s1, 1.31, 1.255, 0, 1.37, 0.44, rawTex);
    box(s1, 1.27, 0.075, 0.29, 0, 0.57, 0.55, M.chrome, 0.02);
    for (gi = 0; gi < 3; gi++) { box(s1, 1.15, 0.021, 0.12, 0, 0.58 + gi * 0.15, -0.35, M.edge, 0.006); }
    tube(s1, [[0.69, 0.43, -0.2], [0.89, 0.65, -0.2], [0.89, 1.8, -0.2], [0.65, 1.99, -0.2]], 0.033, M.chrome);
    box(s1, 0.9, 0.34, 0.62, 0, 2.4, 0.02, M.dark, 0.05);
    box(s1, 0.72, 0.03, 0.42, 0, 2.585, 0.02, glowMat(0.9), 0.01);

    /* 2 · Annotation & QA (rebuilt from the engine, without the film reels): a head over the belt boxes and tags each card,
       a row of lights (one per step of the process) checks it, and a sign says whose work it is */
    var s2 = stations[1].group;
    box(s2, 1.74, 0.62, 1.33, 0, 0.65, -0.05, M.ivory, 0.13);
    box(s2, 1.5, 0.1, 1.16, 0, 0.99, -0.04, M.body, 0.025);
    [-0.68, 0.68].forEach(function (x) { cyl(s2, 0.065, 1.73, x, 1.35, -0.18, M.chrome); box(s2, 0.22, 1.8, 0.22, x, 1.37, -0.44, M.ivory, 0.035); });
    box(s2, 1.82, 0.27, 0.4, 0, 2.28, -0.35, M.body, 0.045);
    box(s2, 1.55, 0.06, 0.06, 0, 2.13, -0.115, M.chrome, 0.01);
    box(s2, 0.18, 0.14, 1.75, 0.2, 2.24, 0.55, M.warm, 0.03);
    box(s2, 0.1, 0.05, 1.6, 0.2, 2.15, 0.6, M.chrome, 0.01);
    var head = new THREE.Group(); head.userData.moving = true; s2.add(head);
    head.position.set(0.2, 1.98, 1.24);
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

    /* 3 · Train (rebuilt from the admin console): rings turn around a glowing core and the screen draws a learning curve */
    var s3 = stations[2].group;
    box(s3, 1.9, 0.66, 1.36, 0, 0.67, -0.04, M.body, 0.11);
    var con = new THREE.Group(); con.position.set(0, 1.22, -0.02); con.rotation.x = 0.3; s3.add(con);
    box(con, 1.76, 0.12, 1.27, 0, 0, 0, M.ivory, 0.04);
    var curve = canvasTexture(640, 340, null), curveAt = -1;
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
    var toggles = [];
    for (gi = 0; gi < 4; gi++) {
      var tx = -0.57 + gi * 0.38;
      cyl(con, 0.074, 0.035, tx, 0.1, 0.45, M.dark);
      var tg = cyl(con, 0.025, 0.15, tx, 0.19, 0.45, M.chrome); tg.rotation.x = -0.4; tg.userData.moving = true; toggles.push(tg);
    }
    for (gi = 0; gi < 7; gi++) { box(s3, 0.55, 0.027, 0.02, 0, 0.46 + gi * 0.05, 0.655, M.dark, 0.003); }
    cyl(s3, 0.05, 0.78, 0, 1.45, -0.62, M.chrome);
    cyl(s3, 0.2, 0.08, 0, 1.08, -0.62, M.dark);
    var coreMat = glowMat(1.6), rings = [];
    var core = ball(s3, 0.17, 0, 2.18, -0.62, coreMat); core.userData.moving = true;
    [0.62, 0.5, 0.38].forEach(function (r, k) {
      var ring = new THREE.Mesh(new THREE.TorusGeometry(r, 0.03, 8, 56), k === 1 ? M.warm : M.chrome);
      ring.position.set(0, 2.18, -0.62); ring.castShadow = true; ring.userData.moving = true; s3.add(ring); rings.push(ring);
    });

    /* 4 · Test (rebuilt from the checkout, without the coin and the price): the AI gets an example it has not seen
       and the printer prints a tick or a cross */
    var s4 = stations[3].group;
    box(s4, 1.91, 0.63, 1.32, 0, 0.65, -0.06, M.ivory, 0.12);
    box(s4, 1.96, 0.19, 1.38, 0, 0.42, -0.04, M.body, 0.04);
    box(s4, 1.02, 0.25, 0.91, -0.33, 1.04, -0.03, M.body, 0.045);
    for (var row = 0; row < 3; row++) { for (var col = 0; col < 3; col++) { box(s4, 0.19, 0.085, 0.17, -0.62 + col * 0.27, 1.21, 0.27 - row * 0.24, M.ivory, 0.022); } }
    box(s4, 0.64, 0.6, 0.52, 0.58, 1.04, -0.15, M.body, 0.045);
    box(s4, 0.48, 0.07, 0.09, 0.59, 1.37, -0.1, M.dark, 0.01);
    cyl(s4, 0.06, 0.7, -0.35, 1.55, -0.56, M.chrome);
    box(s4, 1.34, 0.74, 0.16, -0.35, 2.1, -0.56, M.body, 0.045);
    var results = [], testCard = -1;
    var testTex = canvasTexture(512, 272, null);
    function drawTest() {
      var c = testTex.ctx;
      c.fillStyle = "#12201c"; c.fillRect(0, 0, 512, 272);
      print(c, String(T.unseen || "").toUpperCase(), 22, 40, 20, "#9cae91", 550, F.mono, 300);
      if (testCard >= 0) {
        art(c, cards[testCard], 22, 58, 250, 196, { mirror: true });
        var good = mode === "good";
        if (good) { tick(c, 392, 156, 110, C.good, 16); } else { cross(c, 392, 156, 100, C.bad, 16); }
      }
      testTex.texture.needsUpdate = true;
    }
    drawTest();
    screen(s4, 1.24, 0.66, -0.35, 2.1, -0.475, testTex);
    var receipt = new THREE.Group(); receipt.position.set(0.59, 1.37, -0.1); receipt.rotation.x = -0.16; receipt.userData.moving = true; s4.add(receipt);
    var receiptTex = canvasTexture(280, 540, null);
    function drawReceipt() {
      var c = receiptTex.ctx;
      c.fillStyle = "#f4f1ea"; c.fillRect(0, 0, 280, 540);
      print(c, String(T.stations[3] || "").toUpperCase(), 24, 50, 24, "#333d36", 650, F.mono, 230);
      c.strokeStyle = "#8a9189"; c.setLineDash([5, 6]); c.lineWidth = 2; c.beginPath(); c.moveTo(22, 74); c.lineTo(258, 74); c.stroke(); c.setLineDash([]);
      results.slice(-8).forEach(function (ok, i) {
        var y = 116 + i * 52;
        if (ok) { tick(c, 52, y, 34, C.goodInk, 6); } else { cross(c, 52, y, 30, C.badInk, 6); }
        c.fillStyle = "#c9c6bd"; c.fillRect(90, y - 4, 140 - (i % 3) * 26, 8);
      });
      receiptTex.texture.needsUpdate = true;
    }
    drawReceipt();
    var rp = screen(receipt, 0.41, 0.83, 0, 0.415, 0.01, receiptTex); rp.material.side = THREE.DoubleSide;
    cyl(s4, 0.33, 0.09, 1.04, 0.39, 0.55, M.dark);

    /* 5 · AI output (rebuilt from the storefront): the screen shows the raw file and the AI's answer, and beside it
       the AI itself is built from one block per card */
    var s5 = stations[4].group;
    box(s5, 1.3, 0.18, 0.88, -0.32, 0.44, -0.1, M.ivory, 0.045);
    cyl(s5, 0.08, 0.62, -0.32, 0.84, -0.32, M.chrome);
    box(s5, 1.84, 1.12, 0.18, -0.32, 1.58, -0.34, M.ivory, 0.07);
    box(s5, 1.72, 1.0, 0.08, -0.32, 1.58, -0.24, M.dark, 0.04);
    var current = 0;
    var outTex = canvasTexture(896, 520, null);
    function drawOut() {
      var c = outTex.ctx, cd = cards[current];
      c.fillStyle = "#edece3"; c.fillRect(0, 0, 896, 520);
      c.fillStyle = "#dedfd7"; c.fillRect(0, 0, 896, 56);
      c.fillStyle = "#adaeaa"; for (var i = 0; i < 3; i++) { c.beginPath(); c.arc(26 + i * 19, 28, 4, 0, TAU); c.fill(); }
      print(c, String(T.stations[4] || "").toUpperCase(), 92, 36, 18, "#5a625f", 600, F.mono, 400);
      if (!cd) { outTex.texture.needsUpdate = true; return; }
      print(c, String(T.rawFile || "").toUpperCase(), 34, 98, 17, "#6a7271", 600, F.mono, 360);
      art(c, cd, 32, 114, 380, 306, {});
      print(c, String(cd.label || "").toUpperCase(), 34, 460, 17, "#6a7271", 500, F.mono, 370);
      print(c, String(T.answer || "").toUpperCase(), 450, 128, 19, "#6a7271", 600, F.mono, 400);
      var ans = mode === "good" ? cd.right : cd.wrong, words = String(ans).split(" "), line = "", y = 210, size = 64;
      c.font = font(size, 400, F.serif);
      words.forEach(function (wd) {
        var test = line ? line + " " + wd : wd;
        if (c.measureText(test).width > 410 && line) { print(c, line, 450, y, size, "#1d2224", 400, F.serif); line = wd; y += 70; } else { line = test; }
      });
      print(c, line, 450, y, size, "#1d2224", 400, F.serif, 420);
      c.fillStyle = "#cfd2cb"; c.fillRect(452, y + 36, 260, 6); c.fillRect(452, y + 54, 180, 6);
      outTex.texture.needsUpdate = true;
    }
    drawOut();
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
    var P = 15, DROP = 0.1, END = 0.965;
    function nearest(x, z) { var best = 0, dist = Infinity; for (var i = 0; i < 300; i++) { var q = path.getPointAt(i / 300), d = (q.x - x) * (q.x - x) + (q.z - z) * (q.z - z); if (d < dist) { dist = d; best = i / 300; } } return best; }
    var annU = nearest(-1.45, -0.79), trainU = nearest(1.5, -0.75), testU = nearest(3.35, 0.4), outU = nearest(0.93, 2.65);
    var vU = outU / (P * (END - DROP));
    function updateBelt(t) {
      for (var i = 0; i < beltCount; i++) {
        var u = (i / beltCount + t * vU) % 1;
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
    var pipes = new THREE.Group(); platform.add(pipes);
    for (gi = 0; gi < 4; gi++) {
      var a = stations[gi].base, b = stations[gi + 1].base;
      var cv = new THREE.CatmullRomCurve3([a.clone().add(new THREE.Vector3(0.4, 0.12, 0)), a.clone().lerp(b, 0.35).add(new THREE.Vector3(0, 0.1, -0.6)), a.clone().lerp(b, 0.65).add(new THREE.Vector3(0, 0.1, -0.6)), b.clone().add(new THREE.Vector3(-0.4, 0.12, 0))]);
      pipes.add(new THREE.Mesh(new THREE.TubeGeometry(cv, 30, 0.054, 8, false), M.edge));
    }

    /* the cards: one per project, the same raw file in both modes; only the label changes */
    var cardObjs = cards.map(function (cd, i) {
      var g = new THREE.Group(); g.userData.moving = true; g.visible = false; machine.add(g);
      box(g, 0.47, 0.71, 0.04, 0, 0, 0, M.ivory, 0.022);
      var tex = {};
      ["raw", "good", "bad", "fix"].forEach(function (st) { tex[st] = canvasTexture(256, 396, function (c, w, h) { drawCard(c, w, h, cd, st); }).texture; });
      var face = screen(g, 0.43, 0.665, 0, 0, 0.024, tex.raw);
      face.material.side = THREE.DoubleSide;
      return { group: g, face: face, tex: tex, state: "raw", prev: -1, prevU: null };
    });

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
    /* the overview frames the whole machine at any width: the corners of its bounds are projected and the camera moves until they fit */
    var fitTarget = new THREE.Vector3(0, 0.7, 0.4), fitCam = new THREE.PerspectiveCamera(), fitP = new THREE.Vector3(), BOUNDS = [];
    [-6.45, 6.45].forEach(function (x) { [-0.42, 2.95].forEach(function (y) { [-4.15, 4.15].forEach(function (z) { BOUNDS.push(new THREE.Vector3(x, y, z)); }); }); });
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

    /* the story: rounds of about 15 seconds; every card that reaches the output adds one block to the AI */
    var sim = 0, introT = -1, built = 0, complete = false, completeAt = 0, round = 0, fixCard = 0, stampAt = -9, fixing = false, printAt = -9;
    var placed = [], leaving = [], HOLD = Math.min(1.6, 0.6 * P / Math.max(1, N)), roundStart = 0, readySent = false;
    var tmp = new THREE.Vector3(), tmp2 = new THREE.Vector3(), aiWorld = new THREE.Vector3(), hopper = new THREE.Vector3(), beltStart = new THREE.Vector3();
    var off = new THREE.Color(0x1a1e24), white = new THREE.Color(0xffffff), colTmp = new THREE.Color(), lastDraw = -1;
    /* signs for the page: a file passing a station, the fix at station 2, how many blocks the AI has */
    function pass(st, i) { if (hooks.onPass) { hooks.onPass(st, i); } }
    function builtSign() { if (hooks.onBuilt) { hooks.onBuilt(built, N, mode); } }
    var wasFixing = false;
    function dissolve() {
      placed.forEach(function (b) { b.out = sim; leaving.push(b); });
      placed = [];
      built = 0; complete = false; roundStart = sim;
      builtSign();
    }
    function setModeInt(m) {
      if (m === mode) { return; }
      mode = m;
      badge.redraw();
      dissolve();
      fixCard = round % Math.max(1, N);
      drawOut(); drawTest(); drawCurve(0.03);
    }
    function newRound() {
      round++;
      fixCard = round % Math.max(1, N);
      if (auto) { setModeInt(mode === "good" ? "bad" : "good"); if (hooks.onMode) { hooks.onMode(mode); } }
      else { dissolve(); }
    }
    function completeCard(i) {
      if (complete) { newRound(); }
      if (built >= MAXB) { return; }
      placed.push({ slot: built, t: sim, out: -1, mode: mode });
      built++;
      current = i;
      drawOut();
      if (hooks.onCard) { hooks.onCard(i); }
      pass(4, i);
      if (built >= N) { complete = true; completeAt = sim; }
      builtSign();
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
      var t = sim, tact = t * TAU / 4;

      stations.forEach(function (s, i) {
        var pulse = Math.pow(Math.max(0, Math.sin(tact - i * 0.9)), 7), on = hovered === i || marked === i || (camMode === "station" && selected === i);
        s.glow.emissiveIntensity = THREE.MathUtils.lerp(s.glow.emissiveIntensity, on ? 3.2 : (running ? 0.5 + pulse * 0.6 : 0.3), smooth);
      });

      /* cards: dropped at station 1, labelled at station 2, then train, test and output */
      if (running) {
        hopper.copy(stations[0].group.position).add(tmp.set(0, 2.75, 0.1));
        path.getPointAt(0, beltStart); beltStart.y += 0.43;
        aiWorld.copy(stations[4].group.position).add(tmp.set(aiBase.x, aiBase.y + 0.4, aiBase.z));
        fixing = false;
        cardObjs.forEach(function (co, i) {
          var ph = (sim / P + i / N) % 1, g = co.group, st = "raw", s = 1, u = -1;
          g.visible = true;
          if (co.prev >= 0 && ph < co.prev - 0.5) { completeCard(i); }
          if (ph < DROP) {
            var f = ph / DROP;
            g.position.copy(hopper).lerp(beltStart, ease(f)); g.position.y += Math.sin(f * Math.PI) * 0.45;
            g.rotation.set(0, 0.18 + Math.sin(f * Math.PI) * 0.3, Math.sin(f * Math.PI) * -0.12);
            s = Math.min(1, f * 6 + 0.15);
            if (co.prev >= 0 && co.prev < DROP * 0.6 && ph >= DROP * 0.6) { pass(0, i); }
          } else if (ph < END) {
            u = (ph - DROP) / (END - DROP) * outU;
            var ue = u, hop = 0;
            if (u >= annU) {
              st = mode;
              if (mode === "good" && i === fixCard) {
                var sf = (u - annU) / 0.075;
                if (sf < 1) { st = "fix"; fixing = true; ue = u - 0.03 * Math.sin(Math.PI * sf); hop = 0.28 * Math.sin(Math.PI * sf); }
              }
            }
            path.getPointAt(Math.max(0, ue), g.position); g.position.y += 0.43 + hop;
            g.rotation.set(0, 0.18, 0);
            if (co.prevU !== null && co.prevU >= 0) {
              if (co.prevU < annU && u >= annU) { stampAt = sim; pass(1, i); }
              if (co.prevU < trainU && u >= trainU) { pass(2, i); }
              if (co.prevU < testU && u >= testU) { pass(3, i); testCard = i; results.push(mode === "good"); if (results.length > 12) { results.shift(); } drawTest(); drawReceipt(); printAt = sim; }
            }
          } else {
            var f2 = (ph - END) / (1 - END);
            path.getPointAt(outU, tmp); tmp.y += 0.43;
            g.position.copy(tmp).lerp(aiWorld, ease(f2)); st = mode; s = Math.max(0.05, 1 - ease(f2) * 0.95);
          }
          co.prevU = u; co.prev = ph;
          if (co.state !== st) { co.face.material.map = co.tex[st]; co.state = st; }
          g.scale.setScalar(s);
        });
        if (complete && sim - completeAt > HOLD) { newRound(); }
        if (fixing !== wasFixing) { wasFixing = fixing; if (hooks.onFix) { hooks.onFix(fixing); } }
      }

      /* station 2: the head stamps each card; with good data every check light turns on (amber while a card is sent back), with bad data they stay off */
      var ds = sim - stampAt;
      head.position.x = 0.2 + Math.sin(t * 1.3) * 0.06;
      head.position.y = 1.98 - (ds < 0.35 ? Math.sin(ds / 0.35 * Math.PI) * 0.12 : 0);
      beam.visible = ds < 0.4;
      for (var li = 0; li < L; li++) {
        if (mode === "bad") { colTmp.copy(off); }
        else if (fixing) { colTmp.copy(cFix).multiplyScalar(0.8 + 0.6 * Math.abs(Math.sin(t * 9))); }
        else {
          var lit = ds < 2.5 ? clamp((ds * 6 - li) , 0, 1) : 1;
          colTmp.copy(off).lerp(glowCol, 0.35 + 0.65 * lit);
          if (ds < 2.5 && Math.abs(ds * 6 - li) < 0.6) { colTmp.lerp(white, 0.5); }
        }
        qaLights.setColorAt(li, colTmp);
      }
      qaLights.instanceColor.needsUpdate = true;

      /* station 3: with good data the rings line up and the curve settles; with bad data they wobble and it stays jagged */
      var progress = clamp((sim - roundStart) / P, 0, 1), good = mode === "good";
      rings.forEach(function (r, k) {
        var tx2, tz, ty;
        if (good) { var al = ease(progress * 1.4); tx2 = [0.9, -0.7, 0.45][k] * (1 - al); tz = [0.3, -0.4, 0.6][k] * (1 - al); ty = t * 0.9; }
        else { tx2 = [0.9, -0.7, 0.45][k] + 0.45 * Math.sin(t * 1.9 + k * 2.1); tz = 0.4 * Math.sin(t * 2.6 + k); ty = t * (0.7 + 0.5 * k) * (k % 2 ? -1 : 1) + 0.3 * Math.sin(t * 3 + k); }
        r.rotation.x += (tx2 - r.rotation.x) * smooth; r.rotation.z += (tz - r.rotation.z) * smooth; r.rotation.y = ty;
      });
      coreMat.emissiveIntensity = good ? 1.3 + 0.5 * progress : 0.5 + 0.5 * Math.abs(Math.sin(t * 7.3) * Math.sin(t * 3.1));
      toggles.forEach(function (o, i) { o.rotation.x = Math.sin(tact + i) > 0 ? -0.4 : 0.4; });

      /* station 4: the receipt feeds out after each print */
      receipt.scale.y = 0.75 + 0.25 * ease((sim - printAt) / 0.6);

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

      if (sim - lastDraw > 1 / 12 || lastDraw < 0) {
        updateBelt(sim);
        if (Math.abs(progress - curveAt) > 0.012) { drawCurve(progress); curveAt = progress; }
        lastDraw = sim;
      }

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
        hooks.onPins(pins);
      }
      renderer.render(scene, camera);
      if (!readySent && sized) { readySent = true; if (hooks.onReady) { hooks.onReady(); } }
      /* on slow devices only the resolution drops */
      if (playing) {
        frames++; measure += dt;
        if (measure > 4) { if (frames / measure < 43 && pixelRatio > 1) { pixelRatio = Math.max(1, pixelRatio - 0.25); renderer.setPixelRatio(pixelRatio); } frames = 0; measure = 0; }
      }
    }
    renderer.compile(scene, camera);
    kick();

    return {
      setMode: function (m, user) { if (user) { auto = false; } setModeInt(m === "bad" ? "bad" : "good"); kick(); },
      play: function () { playing = true; kick(); },
      pause: function () { playing = false; },
      overview: overview,
      focus: focus,
      mark: function (i) { marked = i == null ? -1 : i; kick(); },
      current: function () { return current; },
      info: function () { return { calls: renderer.info.render.calls, triangles: renderer.info.render.triangles, pixelRatio: renderer.getPixelRatio(), mode: mode, built: built, sim: sim, running: introT >= 3.1, auto: auto }; },
      destroy: destroy
    };
  }
}

window.SanjidFactory = { mount: mount };
})();
