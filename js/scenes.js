/* ---------------------------------------------------------------------------------------------------------------------------
   The project visuals in 3D: one small studio scene per kind of work (the "visual" of a project in js/content.js).

     video       a road diorama: a car brakes inside its 3D box, a dashcam films it, the event lands on the timeline
     noise       headphones with the recording standing between the cups as a field of bars: speech, noise, speech
     transcript  a tape recorder: two speakers on two meters, the transcript running out on paper
     context     the same word in two speech bubbles, read through a magnifier
     voice       a studio microphone and the four criteria as faders
     dataset     picture tiles dropping into a composite, faces masked, next to the finished stack

   js/main.js asks for them: window.SanjidScenes.create(options) returns { attach, ready, snap, theme, sweep, destroy } (it throws when WebGL is
   missing; the flat drawings of js/main.js then stay). There is ONE WebGL canvas for everything: it draws a scene and the picture is
   copied to the visible 2D canvas of each place that shows it. It draws only what is on screen, and slows down on weak devices.
   Everything is built in code here: no models, no image files. three.js is the copy inside js/lanyard.js.
   All words come from work.scenes in js/content.js.

   Six more objects stand beside the sections after the projects: figures, layers, skills, career, degrees and certs. Their words, logos
   and counts come from the sections themselves (setData in js/main.js). They have no background: the page shows around them.

   On the project cards of the home page a visitor can play with the scenes (js/cards.js): see player() below.

   boxlab is the car in its box for "How tight is a tight box?" (js/boxlab.js moves it). The project scenes and boxlab can also be shown as
   an ink drawing (the Drawing switch): see "the drawing style" below.
   --------------------------------------------------------------------------------------------------------------------------- */
(function () {
  "use strict";
  var T = null, doc = document, PI = Math.PI;
  var MINT = 0x6fe3a9, AMBER = 0xf2b65e, VIOLET = 0xab9dff, RED = 0xff5568, IVORY = 0xf0ece1, INK = "#0b0d10";
  var THEMES = {
    dark: { bg: 0x0a0d10, floor: 0x0c1013, env: 0.85, hemi: 0.2, key: 500, rim: 2.4, tint: 110, pool: 0.2 },
    light: { bg: 0xf7faf9, floor: 0xc3c6c5, env: 0.74, hemi: 0.68, key: 450, rim: 1, tint: 22, pool: 0.52 }
  };
  /* each scene is lit in its own colour; the same colours are --c on the cards (css/style.css, .pj[data-v]) */
  var TINT = { video: 0x8f7dff, noise: 0x3fdc95, transcript: 0xffa53d, context: 0xff4d68, voice: 0x2fc9bd, dataset: 0x4f9dff,
    figures: 0x3fdc95, layers: 0x8f7dff, block: 0x2fc9bd, bot: 0x3fdc95, skills: 0x2fc9bd, career: 0x8f7dff, degrees: 0xffa53d, certs: 0x4f9dff, boxlab: 0x3fdc95 };
  /* these stand on the page itself: no background, only their shadow and a pool of light */
  var OPEN = { figures: 1, layers: 1, block: 1, bot: 1, skills: 1, career: 1, degrees: 1, certs: 1, boxlab: 1 };

  /* ---------- numbers ---------- */
  function c01(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }
  function sm(t) { t = c01(t); return t * t * (3 - 2 * t); }
  function seg(v, a, b) { return c01((v - a) / (b - a)); }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function rnd(i) { var s = Math.sin(i * 127.1 + 11.7) * 43758.5453; return s - Math.floor(s); }
  /* settles past its goal once, as a thing with weight does */
  function settle(t) { t = c01(t); return 1 - Math.pow(1 - t, 3) * Math.cos(t * 5.2); }

  /* ---------- canvas textures ---------- */
  var made = [];
  function tex(w, h, draw, wrap) {
    var c = doc.createElement("canvas"), x, t;
    c.width = w; c.height = h;
    x = c.getContext("2d");
    draw(x, w, h);
    t = new T.CanvasTexture(c);
    t.colorSpace = T.SRGBColorSpace;
    t.anisotropy = 8;
    if (wrap) { t.wrapS = t.wrapT = T.RepeatWrapping; }
    made.push(t);
    return t;
  }
  function rr(x, a, b, w, h, r) {
    r = Math.min(r, w / 2, h / 2);
    x.beginPath(); x.moveTo(a + r, b); x.arcTo(a + w, b, a + w, b + h, r); x.arcTo(a + w, b + h, a, b + h, r); x.arcTo(a, b + h, a, b, r); x.arcTo(a, b, a + w, b, r); x.closePath();
  }

  /* ---------- shapes ---------- */
  /* a box with rounded edges */
  function rbox(w, h, d, r, s) {
    s = (s || 3) * 2 + 1;
    r = Math.min(r, w / 2, h / 2, d / 2);
    var g = new T.BoxGeometry(1, 1, 1, s, s, s), p = g.attributes.position, n = g.attributes.normal, hs = 0.5 / s, v = new T.Vector3(), q = new T.Vector3(), i;
    for (i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i);
      q.set(v.x - Math.sign(v.x) * hs, v.y - Math.sign(v.y) * hs, v.z - Math.sign(v.z) * hs).normalize();
      p.setXYZ(i, (w / 2 - r) * Math.sign(v.x) + q.x * r, (h / 2 - r) * Math.sign(v.y) + q.y * r, (d / 2 - r) * Math.sign(v.z) + q.z * r);
      n.setXYZ(i, q.x, q.y, q.z);
    }
    g.userData.box = [w, h, d, r];
    return g;
  }
  function rrShape(w, h, r, K) {
    var s = new (K || T.Shape)(), x = -w / 2, y = -h / 2;
    s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.absarc(x + w - r, y + r, r, -PI / 2, 0); s.lineTo(x + w, y + h - r); s.absarc(x + w - r, y + h - r, r, 0, PI / 2);
    s.lineTo(x + r, y + h); s.absarc(x + r, y + h - r, r, PI / 2, PI); s.lineTo(x, y + r); s.absarc(x + r, y + r, r, PI, PI * 1.5);
    return s;
  }
  function extrude(shape, d, b, seg2) {
    var g = new T.ExtrudeGeometry(shape, { depth: d - 2 * b, bevelEnabled: b > 0, bevelSize: b, bevelThickness: b, bevelSegments: 4, curveSegments: seg2 || 20 });
    g.translate(0, 0, -(d - 2 * b) / 2);
    return g;
  }
  /* a profile turned around the y axis; the outline is put in the order that makes the skin face outwards */
  function lathe(pts, n) {
    var a = 0;
    pts.forEach(function (p, i) { var q = pts[(i + 1) % pts.length]; a += p[0] * q[1] - q[0] * p[1]; });
    if (a < 0) { pts = pts.slice().reverse(); }
    return new T.LatheGeometry(pts.map(function (p) { return new T.Vector2(p[0], p[1]); }), n || 56);
  }
  /* a skin over cross-sections along z: [z, half width, bottom, top, squareness, how much narrower the top is] */
  function loft(st, n) {
    n = n || 40;
    var pos = [], idx = [], i, j, a, c, s, t, x, y, k = st.length;
    st.forEach(function (o) {
      for (i = 0; i < n; i++) {
        a = i / n * PI * 2; c = Math.cos(a); s = Math.sin(a);
        x = Math.sign(c) * Math.pow(Math.abs(c), 2 / o[4]) * o[1];
        t = (Math.sign(s) * Math.pow(Math.abs(s), 2 / o[4]) + 1) / 2;
        y = lerp(o[2], o[3], t);
        pos.push(x * (1 - (o[5] || 0) * t), y, o[0]);
      }
    });
    for (j = 0; j < k - 1; j++) {
      for (i = 0; i < n; i++) {
        a = j * n + i; c = j * n + (i + 1) % n;
        idx.push(a, c, a + n, c, c + n, a + n);
      }
    }
    [0, k - 1].forEach(function (e) {
      var o = st[e], m = pos.length / 3;
      pos.push(0, (o[2] + o[3]) / 2, o[0]);
      for (i = 0; i < n; i++) { if (e) { idx.push(m, e * n + i, e * n + (i + 1) % n); } else { idx.push(m, (i + 1) % n, i); } }
    });
    var g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
    g.setIndex(idx);
    g.computeVertexNormals();
    return g;
  }

  /* ---------- the studio: shared materials, lights and the words on things ---------- */
  function kit(o) {
    var F = o.fonts, K = { words: o.words || {} };
    function phys(c, rough, metal, extra) { var m = new T.MeshPhysicalMaterial({ color: c, roughness: rough, metalness: metal || 0 }); if (extra) { m.setValues(extra); } return m; }
    K.phys = phys;
    K.lit = function (c, k) { return new T.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: k === undefined ? 0.5 : k, roughness: 0.4 }); };
    K.graphite = phys(0x23282e, 0.44, 0.25, { clearcoat: 0.35, clearcoatRoughness: 0.4 });
    K.black = phys(0x0d0f12, 0.5, 0.1, { clearcoat: 0.3, clearcoatRoughness: 0.35 });
    K.matte = phys(0x14181c, 0.82, 0, { specularIntensity: 0.35 });
    K.rubber = phys(0x111316, 0.86, 0);
    K.ivory = phys(IVORY, 0.36, 0, { clearcoat: 0.7, clearcoatRoughness: 0.2 });
    K.alu = phys(0xc6cbd0, 0.27, 1);
    K.steel = phys(0x868d94, 0.34, 1);
    K.brass = phys(0xd2a667, 0.3, 1);
    K.mint = phys(MINT, 0.32, 0, { clearcoat: 0.8, clearcoatRoughness: 0.2, emissive: MINT, emissiveIntensity: 0.12 });
    K.amber = phys(AMBER, 0.32, 0, { clearcoat: 0.8, clearcoatRoughness: 0.2, emissive: AMBER, emissiveIntensity: 0.12 });
    K.glass = phys(0x0a0e12, 0.06, 0.1, { clearcoat: 1, clearcoatRoughness: 0.03 });
    K.pane = phys(0xdff8ec, 0.05, 0, { transparent: true, opacity: 0.16, clearcoat: 1, side: T.DoubleSide, depthWrite: false });
    K.mesh = function (g, m, x, y, z, noShadow) {
      var e = new T.Mesh(g, m);
      e.position.set(x || 0, y || 0, z || 0);
      e.castShadow = !noShadow; e.receiveShadow = !noShadow;
      return e;
    };
    K.group = function (x, y, z) { var g = new T.Group(); g.position.set(x || 0, y || 0, z || 0); for (var i = 3; i < arguments.length; i++) { g.add(arguments[i]); } return g; };
    /* a flat picture; self-lit, so words stay readable in both themes */
    K.decal = function (w, h, t, lit) {
      var m = lit ? new T.MeshStandardMaterial({ map: t, roughness: 0.6, transparent: true }) : new T.MeshBasicMaterial({ map: t, transparent: true, toneMapped: false });
      m.polygonOffset = true; m.polygonOffsetFactor = -2;
      var e = new T.Mesh(new T.PlaneGeometry(w, h), m);
      e.receiveShadow = !!lit;
      return e;
    };
    K.font = function (px, w, fam) { if (fam === "wide") { return (w || 700) + " expanded " + px + "px " + (F.wide || F.sans); } return (w || 600) + " " + px + "px " + (F[fam || "sans"] || "sans-serif"); };
    /* a solid label with words on its face; k: its height */
    K.tag = function (text, mat, ink, k) {
      var px = 84, pad = 46, c = doc.createElement("canvas").getContext("2d"), g = new T.Group(), w, t;
      c.font = K.font(px);
      w = Math.ceil(c.measureText(text).width) + pad * 2;
      t = tex(w, 150, function (x) { x.font = K.font(px); x.fillStyle = ink || INK; x.textAlign = "center"; x.textBaseline = "middle"; x.fillText(text, w / 2, 80); });
      g.add(K.mesh(rbox(k * w / 150, k, k * 0.3, k * 0.15), mat));
      var d = K.decal(k * w / 150, k, t); d.position.z = k * 0.15 + 0.002; g.add(d);
      g.userData.w = k * w / 150;
      return g;
    };
    var glowT = tex(128, 128, function (x) { var g = x.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, "rgba(255,255,255,1)"); g.addColorStop(0.25, "rgba(255,255,255,.42)"); g.addColorStop(1, "rgba(255,255,255,0)"); x.fillStyle = g; x.fillRect(0, 0, 128, 128); });
    K.poolT = tex(256, 256, function (x) { var g = x.createRadialGradient(128, 128, 0, 128, 128, 128); for (var i = 0; i <= 10; i++) { g.addColorStop(i / 10, "rgba(255,255,255," + (Math.pow(1 - i / 10, 1.8)).toFixed(3) + ")"); } x.fillStyle = g; x.fillRect(0, 0, 256, 256); });
    K.glow = function (c, s, a) {
      var e = new T.Sprite(new T.SpriteMaterial({ map: glowT, color: c, opacity: a, transparent: true, depthWrite: false, blending: T.AdditiveBlending }));
      e.scale.setScalar(s);
      return e;
    };
    /* the edges of a box as rods, stronger at the corners: the site's bounding box, in 3D */
    K.bbox = function (w, h, d, m, th) {
      var g = new T.Group(), a, b, L = [[w, 0], [h, 1], [d, 2]];
      L.forEach(function (l) {
        var len = l[0], ax = l[1], o1 = ax === 0 ? h : w, o2 = ax === 2 ? h : d, cap = Math.min(len * 0.24, 0.5);
        for (a = -1; a < 2; a += 2) {
          for (b = -1; b < 2; b += 2) {
            [[len, th * 0.34, 0], [cap, th, -(len - cap) / 2], [cap, th, (len - cap) / 2]].forEach(function (r) {
              var e = new T.Mesh(rbox(ax === 0 ? r[0] + r[1] : r[1], ax === 1 ? r[0] + r[1] : r[1], ax === 2 ? r[0] + r[1] : r[1], r[1] * 0.3, 1), m);
              if (ax === 0) { e.position.set(r[2], a * o1 / 2, b * o2 / 2); } else if (ax === 1) { e.position.set(a * o1 / 2, r[2], b * o2 / 2); } else { e.position.set(a * o1 / 2, b * o2 / 2, r[2]); }
              g.add(e);
            });
          }
        }
      });
      return g;
    };
    return K;
  }

  /* how each scene stands in a tall card: [target x, y, z, distance, turn, tilt, lift] */
  var CARD = {
    video: [-0.35, 0.6, 0.3, 19, -0.34, 0.5, 0.16], noise: [0, 1.5, 0.2, 17.6, 0.1, 0.32, 0.15], transcript: [0.1, 1.5, 0.7, 20.5, 0.06, 0.34, 0.165],
    context: [0, 1.85, 0.1, 20.5, 0, 0.16, 0.17], voice: [0.1, 1.75, 0, 20, 0.12, 0.32, 0.17], dataset: [0.45, 0.45, 0.5, 20, 0.1, 0.72, 0.19]
  };

  /* one softbox room, seen only in reflections */
  function studioEnv(renderer) {
    var s = new T.Scene(), pm = new T.PMREMGenerator(renderer), g = new T.BoxGeometry(1, 1, 1), rt;
    function panel(c, k, x, y, z, w, h, d) { var m = new T.Mesh(g, new T.MeshBasicMaterial({ color: new T.Color(c).multiplyScalar(k) })); m.position.set(x, y, z); m.scale.set(w, h, d); s.add(m); }
    var room = new T.Mesh(g, new T.MeshBasicMaterial({ color: 0x2b3036, side: T.BackSide })); room.scale.set(24, 14, 24); s.add(room);
    panel(0xfff7ea, 9, -3, 6.6, 1, 8, 0.1, 5);
    panel(0xffffff, 6, -11, 2, 3, 0.1, 6, 4);
    panel(0xbfffe0, 4, 11, 2.5, -3, 0.1, 5, 3);
    panel(0xffffff, 3, 3, 2, 11.5, 7, 2, 0.1);
    panel(0x05070a, 1, 0, -6.9, 0, 24, 0.1, 24);
    rt = pm.fromScene(s, 0.035);
    pm.dispose();
    return rt;
  }

  /* =========================================================================================================================
     the six scenes. Each returns { add: group, tick(t), still: the moment shown in still pictures, shots: [whole, three close-ups] }
     a shot: [target x, y, z, distance, turn, tilt] (angles in radians). 1 to 3 follow the project's "closeups" in content.js.
     ========================================================================================================================= */
  var S = {};

  /* what a visitor does to a scene (the project cards, js/cards.js). n: how many things it can be told to show; first: where its dial
     stands at the start. m is the chosen thing (-1: none, the scene runs its own loop), v the dial. tick() never reads those two but their
     eased followers, so every change glides: a is the share of the scene's own loop, w[i] the share of thing i, d the dial and k how much the
     dial counts. s is the time since the last choice. With nothing chosen a scene is exactly what tick(t) alone makes it */
  function player(n, first) {
    var P = { m: -1, v: first, on: false, a: 1, w: [], d: first, k: 0, s: 0, moving: false }, i;
    for (i = 0; i < n; i++) { P.w.push(0); }
    P.n = n;
    P.set = function (m) { P.m = m; P.s = 0; if (m < 0) { P.on = false; P.v = first; } if (P.chose) { P.chose(m); } };
    P.turn = function (v) { P.on = true; P.v = v; if (P.turned) { P.turned(v); } };
    P.value = function () { return P.v; };
    P.ease = function (dt, still) {
      var k = still ? 1 : 1 - Math.exp(-dt * 6), far = 0;
      function to(a, b) { var e = b - a; if (Math.abs(e) < 0.001) { return b; } far = 1; return a + e * k; }
      P.s = still ? 1.6 : P.s + dt;
      P.a = to(P.a, P.m < 0 ? 1 : 0); P.d = to(P.d, P.v); P.k = to(P.k, P.on ? 1 : 0);
      for (i = 0; i < n; i++) { P.w[i] = to(P.w[i], P.m === i ? 1 : 0); }
      if (P.eased && P.eased(dt, k, to)) { far = 1; }
      P.moving = !!far;
    };
    return P;
  }

  /* the white car of the road scene and of the box lab: its rear looks along +z, its wheels stand at y -0.07 */
  function carH(K) {
    var car = new T.Group(), paint = K.phys(0xf4f1e8, 0.3, 0.05, { clearcoat: 1, clearcoatRoughness: 0.08 }), brake = new T.MeshStandardMaterial({ color: 0x7a0f1b, emissive: 0xff2036, emissiveIntensity: 0.4, roughness: 0.25 });
    car.add(K.mesh(loft([[-2.12, 0.62, 0.4, 0.6, 3.2], [-2.04, 0.76, 0.31, 0.68, 3.6], [-1.75, 0.86, 0.26, 0.76, 4.2], [-1.1, 0.91, 0.24, 0.86, 4.8], [-0.3, 0.93, 0.24, 0.92, 5], [0.7, 0.93, 0.24, 0.95, 5], [1.5, 0.91, 0.26, 0.97, 4.8], [1.92, 0.87, 0.3, 0.96, 4.4], [2.08, 0.81, 0.36, 0.9, 4], [2.13, 0.72, 0.42, 0.83, 3.6]], 56), paint));
    car.add(K.mesh(loft([[-1.02, 0.7, 0.8, 0.9, 3, 0.05], [-0.62, 0.79, 0.8, 1.16, 4, 0.12], [-0.22, 0.82, 0.8, 1.37, 5, 0.2], [0.3, 0.83, 0.8, 1.43, 5, 0.22], [0.8, 0.82, 0.8, 1.4, 5, 0.22], [1.2, 0.8, 0.8, 1.22, 4.4, 0.17], [1.6, 0.74, 0.8, 0.98, 3.2, 0.06]], 56), K.glass));
    car.add(K.mesh(loft([[-0.3, 0.6, 1.33, 1.375, 3], [-0.12, 0.665, 1.32, 1.425, 4], [0.3, 0.68, 1.33, 1.46, 4.4], [0.78, 0.665, 1.32, 1.435, 4], [0.96, 0.6, 1.31, 1.375, 3]], 40), paint));
    function pillar(a, b, r) { var c = new T.CatmullRomCurve3([a, b].map(function (q) { return new T.Vector3(q[0], q[1], q[2]); })); car.add(K.mesh(new T.TubeGeometry(c, 6, r, 8), paint)); }
    [-1, 1].forEach(function (s) {
      pillar([s * 0.63, 1.38, 0.88], [s * 0.74, 0.95, 1.56], 0.05); pillar([s * 0.63, 1.37, -0.2], [s * 0.72, 0.9, -0.95], 0.035); pillar([s * 0.67, 1.4, 0.32], [s * 0.82, 0.92, 0.36], 0.03);
      car.add(K.mesh(rbox(0.4, 0.16, 0.14, 0.055), brake, s * 0.54, 0.765, 2.085));
      var g1 = K.glow(0xff2a3c, 0.95, 0.9); g1.position.set(s * 0.54, 0.765, 2.24); car.add(g1);
      car.add(K.mesh(rbox(0.2, 0.13, 0.16, 0.05), paint, s * 0.98, 0.98, -0.52));
      [-1.32, 1.3].forEach(function (z) {
        var w = new T.Group(); w.position.set(s * 0.85, 0.33, z); w.rotation.z = PI / 2;
        w.add(K.mesh(new T.CylinderGeometry(0.4, 0.4, 0.16, 36), K.rubber, 0, 0, 0), K.mesh(lathe([[0, -0.11], [0.27, -0.11], [0.33, -0.08], [0.335, 0], [0.33, 0.08], [0.27, 0.11], [0, 0.11]], 36), K.rubber, 0, -s * 0.03, 0));
        for (var q = 0; q < 5; q++) { var sp = K.mesh(rbox(0.06, 0.03, 0.4, 0.012, 1), K.alu, 0, -s * 0.145, 0); sp.rotation.y = q * PI / 5; w.add(sp); }
        w.add(K.mesh(new T.TorusGeometry(0.215, 0.018, 8, 36).rotateX(PI / 2), K.alu, 0, -s * 0.145, 0));
        car.add(w);
      });
    });
    car.add(K.mesh(rbox(0.5, 0.04, 0.05, 0.02), brake, 0, 1.37, 0.98), K.mesh(rbox(1.3, 0.13, 0.12, 0.05), K.black, 0, 0.42, 2.08), K.mesh(rbox(0.46, 0.14, 0.03, 0.02), K.ivory, 0, 0.6, 2.135));
    return { g: car, brake: brake };
  }

  S.video = function (K) {
    var W = K.words, G = new T.Group(), R = new T.Group(), LEN = 7.4, WID = 4.3, i;
    R.rotation.y = -0.62; R.position.set(0.35, 0, -0.75);
    G.add(R);
    R.add(K.mesh(rbox(WID, 0.42, LEN, 0.12), K.graphite, 0, 0.21, 0));
    /* asphalt: moves under the car */
    var road = tex(512, 1024, function (x, w, h) {
      x.fillStyle = "#33383e"; x.fillRect(0, 0, w, h);
      for (i = 0; i < 9000; i++) { x.fillStyle = rnd(i) > 0.5 ? "rgba(255,255,255,.045)" : "rgba(0,0,0,.12)"; x.fillRect(rnd(i + 0.3) * w, rnd(i + 0.6) * h, 2.4, 2.4); }
      x.fillStyle = "rgba(0,0,0,.1)"; [0.16, 0.36, 0.64, 0.84].forEach(function (p) { x.fillRect(p * w - 16, 0, 32, h); });
      x.fillStyle = "#e9e4d6"; x.fillRect(16, 0, 9, h); x.fillRect(w - 25, 0, 9, h);
      for (i = 0; i < 4; i++) { x.fillRect(w / 2 - 5, i * h / 4 + 34, 10, h / 8); }
    }, true);
    road.repeat.set(1, 1); road.userData.flip = "light";
    var rm = K.mesh(new T.PlaneGeometry(3.3, LEN - 0.16), new T.MeshStandardMaterial({ map: road, roughness: 0.82 }), 0, 0.424, 0); rm.rotation.x = -PI / 2; rm.castShadow = false; R.add(rm);
    var kerb = K.phys(0x8d938f, 0.8);
    [-1, 1].forEach(function (s) { R.add(K.mesh(rbox(0.44, 0.14, LEN - 0.12, 0.04), kerb, s * 1.89, 0.47, 0)); });

    /* street lamps and trees pass by; they grow in at the far end and shrink away at the near end */
    var passing = [], inv = new T.Matrix4(), leaf = K.phys(0x3f7d5e, 0.85), leaf2 = K.phys(0x5a9a72, 0.85), warm = K.lit(0xffd9a0, 1.6);
    function lamp(s) {
      var g = K.group(0, 0, 0, K.mesh(new T.CylinderGeometry(0.028, 0.04, 2, 12), K.steel, 0, 1, 0), K.mesh(rbox(0.6, 0.05, 0.07, 0.02), K.steel, -s * 0.27, 2, 0), K.mesh(rbox(0.3, 0.04, 0.12, 0.02), warm, -s * 0.48, 1.965, 0, true));
      var gl = K.glow(0xffd9a0, 0.8, 0.35); gl.position.set(-s * 0.48, 1.93, 0); g.add(gl);
      return g;
    }
    function tree(k) {
      return K.group(0, 0, 0, K.mesh(new T.CylinderGeometry(0.035, 0.05, 0.6, 8), K.phys(0x6b5444, 0.9), 0, 0.3, 0),
        K.mesh(new T.IcosahedronGeometry(0.32, 3), k ? leaf : leaf2, 0, 0.8, 0), K.mesh(new T.IcosahedronGeometry(0.22, 3), k ? leaf2 : leaf, 0.14, 1.05, 0.05));
    }
    [[-1, 0, 0], [-1, 0.17, 1], [-1, 0.34, 1], [-1, 0.5, 0], [-1, 0.67, 1], [-1, 0.84, 1]].forEach(function (d, k) {
      var g = d[2] ? tree(k % 2) : lamp(d[0]); g.position.set(d[0] * 1.9, 0.54, 0); R.add(g); passing.push([g, d[1]]);
    });

    /* the speed limit signs on the car's side of the road: a red ring around the number. They pass like the lamps do, one after the other */
    var SIGN = 0.3, over = 0;
    var limits = W.limits.map(function (n) { return tex(400, 400, function (x) {
      x.beginPath(); x.arc(200, 200, 198, 0, 7); x.fillStyle = "#d3202f"; x.fill(); x.beginPath(); x.arc(200, 200, 150, 0, 7); x.fillStyle = "#fbfaf4"; x.fill();
      x.fillStyle = "#101214"; x.textAlign = "center"; x.textBaseline = "middle"; x.font = K.font(n.length > 2 ? 124 : 158, 700); x.fillText(n, 200, 188); x.font = K.font(54, 600); x.fillText(W.unit, 200, 288);
    }); });
    var face = K.group(0, 1.84, 0.05, K.mesh(new T.CylinderGeometry(0.43, 0.43, 0.05, 48).rotateX(PI / 2), K.steel)), nums = limits.map(function (m) { var d = K.decal(0.86, 0.86, m, true); d.position.z = 0.03; face.add(d); return d; }); face.rotation.y = 0.45;
    var sign = K.group(0, 0, 0, K.mesh(new T.CylinderGeometry(0.03, 0.036, 1.84, 12), K.steel, 0, 0.92, 0), face); sign.position.set(1.9, 0.54, 0); R.add(sign); passing.push([sign, SIGN]);

    /* the car, rear towards us */
    var cr = carH(K), car = cr.g, brake = cr.brake;
    car.scale.setScalar(0.79); car.position.set(0.8, 0.43, -0.35);
    R.add(car);

    /* a CNG auto-rickshaw ahead in the other lane */
    var cng = new T.Group(), green = K.phys(0x1f8f5a, 0.4, 0, { clearcoat: 0.7 });
    cng.add(K.mesh(loft([[-1, 0.2, 0.3, 0.62, 3], [-0.8, 0.4, 0.24, 0.78, 3.4], [-0.3, 0.56, 0.22, 0.72, 4.5], [0.7, 0.58, 0.22, 0.78, 5], [0.86, 0.52, 0.28, 0.72, 4]], 36), green),
      K.mesh(loft([[-0.62, 0.42, 1.28, 1.36, 3], [-0.4, 0.55, 1.24, 1.46, 4], [0.6, 0.57, 1.2, 1.48, 4.4], [0.84, 0.5, 1.18, 1.36, 3.4]], 36), green),
      K.mesh(loft([[-0.6, 0.4, 0.7, 1.3, 4, 0.05], [0.72, 0.53, 0.7, 1.3, 6, 0.02], [0.8, 0.49, 0.72, 1.28, 6, 0.02]], 36), K.glass), K.mesh(rbox(0.5, 0.1, 0.04, 0.02), K.ivory, 0, 0.45, 0.88));
    [[-0.46, 0.62], [0.46, 0.62], [0, -0.72]].forEach(function (q) { cng.add(K.mesh(new T.CylinderGeometry(0.21, 0.21, 0.13, 24).rotateZ(PI / 2), K.rubber, q[0], 0.21, q[1])); });
    cng.scale.setScalar(0.72); R.add(cng);

    /* the 3D box and its label. The box is measured from the car itself, so "edge to edge" is exact */
    var CB = new T.Box3(), cb = new T.Box3(), CS, CM, P = player(4, 0);
    car.updateMatrixWorld(true); inv.copy(car.matrixWorld).invert();
    car.traverse(function (e) { if (e.isMesh) { e.geometry.computeBoundingBox(); CB.union(cb.copy(e.geometry.boundingBox).applyMatrix4(e.matrixWorld).applyMatrix4(inv)); } });
    CS = CB.getSize(new T.Vector3()).multiplyScalar(0.79); CM = CB.getCenter(new T.Vector3()).multiplyScalar(0.79);
    var boxM = K.lit(MINT, 0.9), box = K.bbox(CS.x, CS.y, CS.z, boxM, 0.05); R.add(box);
    var exact = K.bbox(CS.x, CS.y, CS.z, K.lit(AMBER, 0.8), 0.024); R.add(exact);
    var labs = [W.brake, W.accel, W.corner].map(function (q, k) { var l = K.tag(q, k ? K.amber : K.mint, INK, 0.36); R.add(l); return l; });
    /* the speed held against the sign the car passed last: within the limit or over it. calm is the plain label of the scene's own loop */
    var redM = K.phys(RED, 0.35, 0, { clearcoat: 0.7, emissive: RED, emissiveIntensity: 0.18 });
    var calm = K.tag(W.within, K.mint, INK, 0.36); R.add(calm);
    var spd = W.limits.map(function (n, k) { var bad = +W.speeds[k] > +n, l = K.tag(W.speeds[k] + " " + W.unit + ": " + (bad ? W.over : W.within), bad ? redM : K.mint, bad ? "#ffffff" : INK, 0.34); l.userData.bad = bad; R.add(l); return l; });
    var box2 = K.bbox(1.02, 1.24, 1.55, K.lit(AMBER, 0.55), 0.03); R.add(box2);

    /* the dashcam: lens to the road, its screen (the driver camera) to us */
    var cam = K.group(-1.62, 1.72, 3.05); cam.rotation.set(0.05, 0.3, 0); R.add(cam);
    cam.add(K.mesh(rbox(1.72, 1.06, 0.34, 0.13, 4), K.black));
    var drv = tex(640, 380, function (x, w, h) {
      var g = x.createLinearGradient(0, 0, w, h); g.addColorStop(0, "#1c2a33"); g.addColorStop(1, "#0d1418"); x.fillStyle = g; x.fillRect(0, 0, w, h);
      x.fillStyle = "#33505a"; x.fillRect(0, 40, 130, 170); x.fillRect(w - 120, 40, 120, 170);
      x.fillStyle = "#121a1f"; rr(x, 200, 90, 240, 330, 60); x.fill();
      x.fillStyle = "#4b6f7c"; rr(x, 170, 262, 300, 200, 90); x.fill();
      x.fillStyle = "#c89a78"; rr(x, 292, 210, 56, 80, 20); x.fill(); x.beginPath(); x.ellipse(320, 168, 56, 70, 0, 0, 7); x.fill();
      x.fillStyle = "#17120f"; x.beginPath(); x.ellipse(320, 126, 62, 44, 0, PI, 0); x.fill(); x.fillRect(258, 122, 12, 40); x.fillRect(370, 122, 12, 40);
      x.strokeStyle = "#0a0f12"; x.lineWidth = 22; x.beginPath(); x.arc(320, 470, 150, PI * 1.12, PI * 1.88); x.stroke();
      x.strokeStyle = "#6fe3a9"; x.lineWidth = 7; [[236, 76, 1, 1], [404, 76, -1, 1], [236, 258, 1, -1], [404, 258, -1, -1]].forEach(function (q) { x.beginPath(); x.moveTo(q[0] + 34 * q[2], q[1]); x.lineTo(q[0], q[1]); x.lineTo(q[0], q[1] + 34 * q[3]); x.stroke(); });
      x.fillStyle = "#e9f5ef"; x.font = K.font(30, 600); x.fillText(W.driver, 24, h - 26);
    });
    var scr = K.decal(1.46, 0.84, drv); scr.position.z = 0.173; cam.add(scr);
    var lens = K.group(0, 0, -0.17, K.mesh(lathe([[0, 0.16], [0.18, 0.16], [0.24, 0.13], [0.27, 0.05], [0.3, 0]], 40).rotateX(-PI / 2), K.steel)); cam.add(lens);
    cam.add(K.mesh(new T.CylinderGeometry(0.05, 0.05, 1.05, 16), K.steel, 0, -0.95, 0)); cam.add(K.mesh(rbox(0.5, 0.08, 0.4, 0.04), K.black, 0, -1.2, 0));
    var rec = K.mesh(new T.SphereGeometry(0.035, 16, 12), K.lit(RED, 1.4), 0.72, 0.46, 0.165, true); cam.add(rec);

    /* the event timeline */
    var tl = K.group(2.75, 0, 2.2); tl.rotation.y = 0.34; tl.scale.setScalar(0.84); G.add(tl);
    tl.add(K.mesh(rbox(4.3, 0.2, 0.86, 0.09), K.matte, 0, 0.1, 0));
    var tk = tex(1024, 200, function (x, w, h) {
      x.fillStyle = "rgba(255,255,255,.34)"; for (i = 0; i <= 40; i++) { x.fillRect(32 + i * 24 - 1, 24, 2, i % 5 ? 12 : 24); }
      x.fillStyle = "#dfe4e1"; x.font = K.font(34, 500); x.textAlign = "center"; x.font = K.font(32, 500); x.fillText(W.accel, 125, 178); x.fillText(W.speeding, 665, 178); x.fillText(W.corner, 900, 178); x.fillStyle = "#6fe3a9"; x.font = K.font(32, 600); x.fillText(W.brake, 400, 178);
    });
    tk.userData.flip = "light"; var td = K.decal(4.1, 0.8, tk); td.rotation.x = -PI / 2; td.position.y = 0.203; tl.add(td);
    var evs = [[-1.55, 0.55, K.amber], [-0.45, 0.9, K.mint], [1.55, 0.55, K.amber], [0.61, 0.6, redM]].map(function (e) { var m = K.mesh(new T.CapsuleGeometry(0.075, e[1] - 0.15, 8, 16).rotateZ(PI / 2), e[2], e[0], 0.28, 0); tl.add(m); return m; });
    var run = 0; P.eased = function (dt) { run += dt * (P.w[1] * 0.75 - P.w[0] * 0.12 + P.w[3] * 0.1 * over); };
    var ph = K.group(0, 0.42, 0, K.mesh(rbox(0.035, 0.5, 0.035, 0.015, 1), K.ivory), K.mesh(new T.SphereGeometry(0.085, 24, 16), K.ivory, 0, 0.3, 0)); tl.add(ph);

    return { add: G, still: 3.6, play: P, hit: [[evs[1], 0], [evs[0], 1], [evs[2], 2], [evs[3], 3], [sign, 3]],
      len: 9, steps: [[0, 1.4], [2.1, 3.7], [6.3, 7.6]], pins: [[car, 0.3, 1.45, 0.3], [cam, 0.5, 0.42, 0.18], [tl, 0.02, 0.55, 0]],
      shots: [[0.45, 0.7, 0.1, 13.8, 0, 0.4], [0.75, 0.95, -1, 6.9, -0.36, 0.3], [-3, 1.75, 1.7, 4.2, -0.3, 0.1], [2.75, 0.3, 2.2, 5.6, 0.3, 0.62]],
      tick: function (t) {
        var c = t % 9, q = P.a, act = P.s % 3.6, go = sm(seg(act, 0.1, 0.45)) * (1 - sm(seg(act, 2.6, 3.3))), sway = P.s * 1.7;
        var b = sm(seg(c, 2.1, 2.45)) * (1 - sm(seg(c, 6.2, 6.8))) * q + go * P.w[0], own = settle(seg(c, 2.35, 3.05)) * (1 - sm(seg(c, 6.4, 6.8))) * q, on = Math.min(1.1, own + Math.max(1 - q, P.k * q)), up = go * P.w[1], cw = P.w[2];
        /* distance driven: slower while braking, the same at the start and end of every loop (whole road lengths) */
        var u = c / 9, dist = (u + 0.07 * Math.sin(u * PI * 2)) * 3 + Math.floor(t / 9) * 3 + run;
        road.offset.y = dist % 1;
        passing.forEach(function (q) { var p = (q[1] + dist) % 1, k = sm(seg(p, 0, 0.09)) * (1 - sm(seg(p, 0.9, 0.99))); q[0].position.z = (p - 0.5) * (LEN - 0.4); q[0].scale.setScalar(Math.max(0.001, k)); });
        car.rotation.set(b * -0.022 + up * 0.03 + Math.sin(t * 9) * 0.0012, 0.17 * Math.sin(sway) * cw, -0.035 * Math.sin(sway) * cw);
        car.position.set(0.8 - 0.15 * (1 - Math.cos(sway)) * cw, 0.43 + Math.sin(t * 7.3) * 0.003, -0.35 + b * 0.18 - up * 0.5 + cw * 0.45);
        cng.position.set(-0.78, 0.43, -2 - 0.3 * Math.sin(u * PI * 2) * (1 - cw) - 0.62 * cw); box2.position.set(-0.78, 1.0, cng.position.z);
        brake.emissiveIntensity = 0.25 + 1.5 * b;
        car.children.forEach(function (e) { if (e.isSprite) { e.material.opacity = 0.02 + 0.3 * b; } });
        /* the box: a looser one grows from the road up, so it always holds the exact one (or is held by it) */
        var g = 1 + 2 * P.d, gs = Math.max(0.001, (1.16 - 0.16 * on) * g);
        box.scale.setScalar(gs); box.visible = on > 0.02; box.rotation.y = exact.rotation.y = car.rotation.y;
        exact.position.set(car.position.x + CM.x, 0.43 + CM.y, car.position.z + CM.z); box.position.copy(exact.position); box.position.y += CS.y * (g - 1) / 2;
        exact.visible = P.k > 0.02 && Math.abs(P.d) > 0.012;
        labs.forEach(function (l, k) { var s = k ? P.w[k] : Math.max(own, P.w[0]); l.visible = s > 0.02; l.scale.setScalar(Math.max(0.001, s)); l.position.set(car.position.x, 0.43 + CS.y * g + 0.3, car.position.z + CM.z + CS.z * g / 2 + 0.04); });
        /* while the car just drives, its speed is within the limit */
        var cs = sm(seg(c, 0.15, 0.5)) * (1 - sm(seg(c, 1.6, 1.95))) * q, nth = function (v) { var m = nums.length; return ((Math.floor(v) - 1) % m + m) % m; };
        calm.visible = cs > 0.02; calm.scale.setScalar(Math.max(0.001, cs)); calm.position.copy(labs[0].position);
        /* which sign is on the road, and which one counts: a limit holds from the moment the car has passed its sign */
        var seen = nth(SIGN + dist), past = SIGN + dist - 0.45, held = nth(past), part = past - Math.floor(past), show = P.w[3] * sm(seg(part, 0, 0.07)) * (1 - sm(seg(part, 0.93, 1)));
        nums.forEach(function (d, k) { d.visible = k === seen; });
        spd.forEach(function (l, k) { var s = k === held ? show : 0; l.visible = s > 0.02; l.scale.setScalar(Math.max(0.001, s)); l.position.copy(labs[0].position); });
        over = spd[held].userData.bad ? show : 0;
        var here = P.w[3] * evs[3].position.x + P.w[0] * evs[1].position.x + P.w[1] * evs[0].position.x + P.w[2] * evs[2].position.x;
        ph.position.x = lerp(-1.95, 1.95, u) * q + here;
        evs.forEach(function (e, k) { var s = 1 + 0.6 * (k === 3 ? over : Math.max(k === 1 ? own : 0, P.w[[1, 0, 2][k]])); e.scale.set(1, s, s); });
        rec.material.emissiveIntensity = Math.sin(t * 4) > 0 ? 1.8 : 0.3;
      } };
  };

  S.noise = function (K) {
    var W = K.words, G = new T.Group(), NX = 50, NZ = 9, n = NX * NZ, i, dum = new T.Object3D(), col = new T.Color();
    G.rotation.y = -0.34;
    /* the headphones: cups either side, the band over the top */
    function arch(ro, ri, up) {
      var s = new T.Shape(), k = 110, a;
      for (i = 0; i <= k; i++) { a = PI * i / k; s[i ? "lineTo" : "moveTo"](Math.cos(a) * ro, Math.sin(a) * (ro + up)); }
      for (i = k; i >= 0; i--) { a = PI * i / k; s.lineTo(Math.cos(a) * ri, Math.sin(a) * (ri + up)); }
      s.closePath();
      return s;
    }
    var band = K.mesh(extrude(arch(3.12, 3.0, -0.95), 0.5, 0.05, 4), K.alu, 0, 1.62, 0), pad = K.mesh(extrude(arch(2.99, 2.84, -0.95), 0.58, 0.07, 4), K.rubber, 0, 1.6, 0);
    G.add(band, pad);
    [-1, 1].forEach(function (s) {
      var c = K.group(s * 3.02, 1.28, 0); c.rotation.z = s * PI / 2 * -1; G.add(c);
      /* outwards is +y here */
      c.add(K.mesh(lathe([[0, 0.44], [0.5, 0.43], [0.78, 0.37], [0.95, 0.24], [1.0, 0.06], [0.98, -0.02], [0, -0.02]], 64), K.graphite),
        K.mesh(new T.TorusGeometry(0.985, 0.028, 12, 72).rotateX(PI / 2), K.alu, 0, 0.05, 0), K.mesh(new T.TorusGeometry(0.72, 0.23, 24, 64).rotateX(PI / 2).scale(1, 0.95, 1), K.rubber, 0, -0.16, 0),
        K.mesh(new T.CylinderGeometry(0.72, 0.72, 0.06, 48), K.black, 0, -0.08, 0), K.mesh(new T.TorusGeometry(0.42, 0.022, 10, 56).rotateX(PI / 2), K.mint, 0, 0.436, 0), K.mesh(new T.CylinderGeometry(0.2, 0.2, 0.02, 40), K.alu, 0, 0.445, 0));
      G.add(K.mesh(rbox(0.12, 0.85, 0.34, 0.05), K.alu, s * 3.06, 1.98, 0));
    });
    /* the recording, standing between them */
    G.add(K.mesh(rbox(5.1, 0.22, 2.5, 0.1), K.graphite, 0, 0.11, 0.1));
    var bars = new T.InstancedMesh(rbox(0.066, 1, 0.15, 0.03, 1), new T.MeshPhysicalMaterial({ roughness: 0.34, clearcoat: 0.6, clearcoatRoughness: 0.25 }), n); bars.castShadow = bars.receiveShadow = true; bars.frustumCulled = false; G.add(bars);
    var A = 21, B = 33, cm = new T.Color(MINT), cd = new T.Color(0x2d8a63), ca = new T.Color(AMBER), cb = new T.Color(0x8c6a3a), cw = new T.Color(0xffffff);
    /* the pointer raises the bars under it; the dial adds a floor of noise to the whole recording */
    var P = player(2, 0.35), hx0 = 0, hz0 = 0, hk = 0, hot = false, plane = new T.Plane(new T.Vector3(0, 1, 0), 0), hp = new T.Vector3();
    P.eased = function (dt, k, to) { hk = to(hk, hot ? 1 : 0); };
    function over(ray) {
      var o = ray.ray.clone(), was = hot; o.applyMatrix4(G.matrixWorld.clone().invert()); plane.constant = -0.6;
      hot = !!o.intersectPlane(plane, hp) && Math.abs(hp.x) < 2.6 && Math.abs(hp.z - 0.1) < 1.5;
      if (hot) { hx0 = hp.x; hz0 = hp.z; }
      return hot || was;
    }
    function height(x, z, t) {
      var zf = 1 - Math.pow(Math.abs(z - 4) / 5.2, 1.6), v;
      if (x >= A && x < B) { return 0.16 + 0.13 * rnd(x * 7 + z * 13 + Math.floor(t * 7) * 0.37) + 0.05 * Math.sin(t * 9 + x + z * 2); }
      v = Math.abs(Math.sin(x * 0.62 + 0.4) * 0.8 + Math.sin(x * 1.31 + z * 0.24) * 0.45) * (0.45 + 0.55 * Math.abs(Math.sin(x * 0.21 + 1.1)));
      return 0.1 + zf * v * (1.12 + 0.22 * Math.sin(t * 2.4 + x * 0.5 + z * 0.35));
    }
    var pane = K.group(0, 0.95, 0.1, K.mesh(rbox(0.03, 1.7, 2.3, 0.014, 1), K.pane, 0, 0, 0, true), K.mesh(rbox(0.045, 0.045, 2.36, 0.02, 1), K.lit(MINT, 1), 0, 0.86, 0, true), K.mesh(rbox(0.045, 1.7, 0.045, 0.02, 1), K.lit(MINT, 1), 0, 0, 1.17, true)); G.add(pane);
    /* tags stand in front of what they name */
    function px(x) { return (x - (NX - 1) / 2) * 0.097; }
    var tags = [[0, A, W.speech, K.mint], [A, B, W.noise, K.amber], [B, NX, W.speech, K.mint]].map(function (q) {
      var x0 = px(q[0]), x1 = px(q[1] - 1), g = K.tag(q[2], q[3], INK, 0.34); g.position.set((x0 + x1) / 2, 0.36, 1.62); g.rotation.x = -0.32; G.add(g);
      G.add(K.mesh(rbox(x1 - x0 + 0.05, 0.05, 0.05, 0.02, 1), q[3], (x0 + x1) / 2, 0.245, 1.24));
      return g;
    });
    /* what was said, typed out as lines */
    var lines = [], lm = K.phys(0xb9c0bd, 0.5);
    [[0.7, 0.5, 0.95, 0.4, 0.8], [0.5, 1.0, 0.6, 0.75]].forEach(function (r, k) {
      var x = -2.3; r.forEach(function (w, j) { var m = K.mesh(rbox(w, 0.09, 0.16, 0.045, 2), (j + k) % 4 === 2 ? K.mint : lm, x + w / 2, 0.05, 2.22 + k * 0.34); m.userData.at = (k * 5 + j) / 11; G.add(m); lines.push(m); x += w + 0.14; });
    });
    return { add: G, still: 7.6, play: P, over: over, hit: [[tags[0], 0], [tags[2], 0], [tags[1], 1]],
      len: 10, steps: [[0.7, 2.6], [4.4, 5.5], [6.5, 8.6]], pins: [[G, -1.55, 0.95, 1.1], [G, 0.12, 0.62, 1.25], [G, -1.7, 0.1, 2.3]],
      shots: [[0, 1.5, 0.3, 13.2, 0, 0.27], [-1.5, 0.8, 0.5, 6.6, -0.32, 0.36], [0.2, 0.55, 0.7, 5.2, 0.1, 0.44], [-0.9, 0.25, 2.1, 5.6, -0.2, 0.56]],
      tick: function (t) {
        var u = (t % 10) / 10, sw = u * 1.16 - 0.08, hx = sw * (NX - 1), x, z, k = 0, h, f;
        pane.position.x = px(hx); pane.visible = sw > 0 && sw < 1;
        for (z = 0; z < NZ; z++) {
          for (x = 0; x < NX; x++) {
            var bad = x >= A && x < B, nf = P.k * P.d * (0.2 + 0.62 * rnd(x * 5 + z * 17 + Math.floor(t * 8) * 0.41)) * (1 - P.w[0]), mine;
            mine = lerp(0.035, height(x, z, t), 1 - P.w[bad ? 0 : 1]); f = Math.max(0, 1 - Math.abs(x - hx + 1.5) / 3);
            h = bad ? mine + nf * 0.5 : Math.max(mine, nf);
            if (hk > 0.01) { var ddx = px(x) - hx0, ddz = -0.95 + z * 0.262 - hz0, near = hk * Math.exp(-(ddx * ddx + ddz * ddz) * 5); h += near * 0.5; f = Math.max(f, near); }
            h *= 1 + 0.16 * f;
            dum.position.set(px(x), 0.21 + h / 2, -0.95 + z * 0.262); dum.scale.set(1, h, 1); dum.updateMatrix(); bars.setMatrixAt(k, dum.matrix);
            if (bad) { col.copy(cb).lerp(ca, c01(h * 2)); } else { col.copy(cd).lerp(cm, c01(h * 0.95)); if (nf > 0.01) { col.lerp(ca, c01(1.25 - mine / nf) * 0.9); } }
            col.lerp(cw, f * 0.4); bars.setColorAt(k++, col);
          }
        }
        bars.instanceMatrix.needsUpdate = true; bars.instanceColor.needsUpdate = true;
        tags.forEach(function (g, q) { var a = [0, A, B][q] / NX, b = [A, B, NX][q] / NX, on = sm(seg(sw, a, a + 0.04)) * (1 - sm(seg(sw, b, b + 0.05))); g.position.y = 0.36 + 0.1 * on; g.scale.setScalar(1 + 0.08 * on); });
        lines.forEach(function (m) { var on = settle(seg(sw, m.userData.at * 0.8, m.userData.at * 0.8 + 0.1)) * (1 - sm(seg(u, 0.965, 1))); m.scale.set(Math.max(0.001, on), 1, 1); m.visible = on > 0.02; });
      } };
  };

  S.transcript = function (K) {
    var W = K.words, G = new T.Group(), D = new T.Group(), i;
    G.rotation.y = 0.3;
    /* the recorder leans back on its stand; its face is the xy plane of D */
    D.position.set(-0.35, 2.02, -0.75); D.rotation.x = -0.3; G.add(D);
    D.add(K.mesh(rbox(5.3, 3.3, 0.8, 0.16, 4), K.ivory, 0, 0, -0.4), K.mesh(rbox(5.02, 3.02, 0.06, 0.03, 2), K.graphite, 0, 0, 0));
    /* reels */
    var plate = new T.Shape(); plate.absarc(0, 0, 1.0, 0, PI * 2);
    for (i = 0; i < 3; i++) {
      var h = new T.Path(), a0 = i * PI * 2 / 3 + 0.26, a1 = a0 + PI * 2 / 3 - 0.52;
      h.absarc(0, 0, 0.84, a0, a1, false); h.absarc(0, 0, 0.36, a1 - 0.12, a0 + 0.12, true); h.closePath(); plate.holes.push(h);
    }
    var reelG = extrude(plate, 0.05, 0.012, 48);
    var reels = [[-1.32, 0.52, 0.8], [1.32, 0.52, 0.56]].map(function (r) {
      var g = K.group(r[0], r[1], 0.05), sp = new T.Group(), pack = K.mesh(new T.CylinderGeometry(1, 1, 0.16, 64).rotateX(PI / 2), K.phys(0x3a2a22, 0.32, 0.1, { clearcoat: 0.5 }), 0, 0, 0.13);
      sp.add(K.mesh(reelG, K.alu, 0, 0, 0.27), K.mesh(new T.CylinderGeometry(1, 1, 0.03, 64).rotateX(PI / 2), K.steel, 0, 0, 0.03), K.mesh(lathe([[0, 0.16], [0.1, 0.16], [0.14, 0.12], [0.26, 0.1], [0.28, 0]], 40).rotateX(PI / 2), K.black, 0, 0, 0.28));
      for (i = 0; i < 3; i++) { sp.add(K.mesh(rbox(0.05, 0.2, 0.05, 0.015, 1), K.alu, Math.cos(i * 2.094) * 0.13, Math.sin(i * 2.094) * 0.13, 0.42)); }
      g.add(pack, sp); D.add(g);
      return { g: g, sp: sp, pack: pack };
    });
    /* the tape path and the head block */
    var tm = K.phys(0x4a352b, 0.3, 0.1, { clearcoat: 0.4 }), tape = [[[-2.05, 0.1], [-1.55, -0.72]], [[-1.55, -0.72], [1.55, -0.72]], [[1.55, -0.72], [1.86, 0.1]]];
    tape.forEach(function (q) { var dx = q[1][0] - q[0][0], dy = q[1][1] - q[0][1], m = K.mesh(new T.BoxGeometry(Math.hypot(dx, dy), 0.012, 0.15), tm, (q[0][0] + q[1][0]) / 2, (q[0][1] + q[1][1]) / 2, 0.18); m.rotation.z = Math.atan2(dy, dx); D.add(m); });
    [-1.55, 1.55, -0.62, 0.62].forEach(function (x, k) { D.add(K.mesh(new T.CylinderGeometry(k < 2 ? 0.1 : 0.06, k < 2 ? 0.1 : 0.06, 0.3, 24).rotateX(PI / 2), K.alu, x, k < 2 ? -0.66 : -0.78, 0.18)); });
    D.add(K.mesh(rbox(0.86, 0.3, 0.32, 0.07), K.steel, 0, -0.6, 0.18), K.mesh(rbox(0.3, 0.05, 0.02, 0.01, 1), K.mint, 0, -0.6, 0.345));
    /* one meter per speaker */
    var needles = [[-1.62, W.s1, "#1f9d68"], [1.62, W.s2, "#b9772a"]].map(function (q, k) {
      var g = K.group(q[0], -1.13, 0.03), face = tex(512, 268, function (x, w, h2) {
        x.fillStyle = "#f4efe0"; rr(x, 0, 0, w, h2, 26); x.fill();
        x.strokeStyle = "#1b1e22"; x.lineWidth = 5; x.beginPath(); x.arc(w / 2, 330, 250, PI * 1.27, PI * 1.73); x.stroke();
        x.strokeStyle = q[2]; x.lineWidth = 15; x.beginPath(); x.arc(w / 2, 330, 236, PI * 1.56, PI * 1.73); x.stroke();
        for (i = 0; i <= 8; i++) { var a = PI * (1.27 + 0.46 * i / 8); x.strokeStyle = "#1b1e22"; x.lineWidth = 4; x.beginPath(); x.moveTo(w / 2 + Math.cos(a) * 250, 330 + Math.sin(a) * 250); x.lineTo(w / 2 + Math.cos(a) * 270, 330 + Math.sin(a) * 270); x.stroke(); }
        x.fillStyle = q[2]; x.font = K.font(46, 600); x.textAlign = "center"; x.fillText(q[1], w / 2, 238);
      });
      g.add(K.mesh(rbox(1.36, 0.76, 0.14, 0.07), K.black)); var d = K.decal(1.2, 0.628, face); d.position.z = 0.073; g.add(d);
      var nd = K.group(0, -0.36, 0.1, K.mesh(rbox(0.018, 0.56, 0.012, 0.005, 1), K.lit(0x20242a, 0), 0, 0.28, 0, true)); g.add(nd); D.add(g);
      return { n: nd, k: k, at: D.children.length - 1 };
    });
    [-0.62, -0.31, 0, 0.31, 0.62].forEach(function (x, k) { D.add(K.mesh(rbox(0.25, 0.4, 0.16, 0.05), k === 2 ? K.mint : K.ivory, x, -1.13, k === 2 ? 0.05 : 0.09)); });
    G.add(K.mesh(rbox(5.0, 0.3, 1.5, 0.1), K.graphite, -0.35, 0.15, -0.75));

    /* the transcript: paper out of the front slot, over the edge and along the floor */
    var H2 = 1600, paper = tex(720, H2, function (x, w, h2) {
      x.fillStyle = "#fbf8ef"; x.fillRect(0, 0, w, h2); x.textBaseline = "middle";
      var rows = [["00:14", 1, [150, 96, 190]], ["00:17", 2, [96, 210, 130]], ["00:21", 1, [210, 120], W.overlap], ["00:22", 2, [120, 170, 84]], ["00:26", 0, [], W.noiseTag], ["00:29", 1, [170, 90, 150]], ["00:33", 2, [130, 220]], ["00:36", 0, [], W.dtmf]], st = h2 / rows.length;
      rows.forEach(function (r, k) {
        var y = (k + 0.5) * st, px = 276, c = ["#6d7178", "#17875a", "#a8681d"][r[1]];
        x.fillStyle = "#30353a"; x.font = K.font(42, 600, "mono"); x.fillText(r[0], 34, y);
        if (r[1]) { x.fillStyle = c; rr(x, 178, y - 33, 74, 66, 16); x.fill(); x.fillStyle = "#fff"; x.font = K.font(40, 700); x.textAlign = "center"; x.fillText("S" + r[1], 215, y + 3); x.textAlign = "left"; }
        x.fillStyle = "#2c3036"; r[2].forEach(function (q) { var ww = Math.min(q, w - 40 - px); if (ww > 20 && !(r[3] && px > 430)) { rr(x, px, y - 13, ww, 26, 13); x.fill(); px += ww + 20; } });
        if (r[3]) { x.font = K.font(40, 600); var tw = x.measureText(r[3]).width + 48, tx = r[1] ? px : 178; x.fillStyle = r[1] ? "#cfc3ff" : "#dcd7c8"; rr(x, tx, y - 34, tw, 68, 34); x.fill(); x.fillStyle = r[1] ? "#33288f" : "#30353a"; x.fillText(r[3], tx + 24, y + 3); }
        x.fillStyle = "rgba(20,24,28,.09)"; x.fillRect(40, y + st / 2 - 1, w - 80, 2);
      });
    }, true);
    var pts = [[0.3, -0.2], [0.33, 0.12], [0.31, 0.42], [0.18, 0.78], [0.06, 1.15], [0.025, 1.6], [0.022, 2.2], [0.022, 2.8], [0.04, 3.2], [0.1, 3.5]], cur = new T.CatmullRomCurve3(pts.map(function (q) { return new T.Vector3(0, q[0], q[1]); })), N = 80, pos = [], uv = [], ix = [], PW = 2.35, Lp = cur.getLength(), v;
    for (i = 0; i <= N; i++) { v = cur.getPointAt(i / N); pos.push(-PW / 2, v.y, v.z, PW / 2, v.y, v.z); var tv = 1 - i / N * Lp / (PW * H2 / 720); uv.push(0, tv, 1, tv); if (i < N) { ix.push(i * 2, i * 2 + 2, i * 2 + 1, i * 2 + 1, i * 2 + 2, i * 2 + 3); } }
    var pg = new T.BufferGeometry(); pg.setAttribute("position", new T.Float32BufferAttribute(pos, 3)); pg.setAttribute("uv", new T.Float32BufferAttribute(uv, 2)); pg.setIndex(ix); pg.computeVertexNormals();
    G.add(K.mesh(pg, new T.MeshStandardMaterial({ map: paper, roughness: 0.85, side: T.DoubleSide }), 0.35, 0.02, 0.05));
    G.add(K.mesh(rbox(2.75, 0.34, 0.5, 0.1), K.graphite, 0.35, 0.4, 0.06), K.mesh(rbox(2.5, 0.03, 0.03, 0.012, 1), K.alu, 0.35, 0.44, 0.32));
    /* a chosen line of the transcript is wound to the same place on the floor, where a frame marks it. rowAt: which line of the paper
       each choice stands for; AT: how far down the paper that place is */
    var P = player(5, 1), rowAt = [0, 1, 2, 4, 7], AT = 2.02, Lt = PW * H2 / 720, shift = 0, seenT = 0, spot = cur.getPointAt(AT / Lp), mark = K.group(0.35, spot.y + 0.045, spot.z + 0.05), mm = K.lit(MINT, 0.9);
    [-1, 1].forEach(function (s) { mark.add(K.mesh(rbox(PW + 0.14, 0.035, 0.035, 0.012, 1), mm, 0, 0, s * 0.33, true), K.mesh(rbox(0.035, 0.035, 0.7, 0.012, 1), mm, s * (PW / 2 + 0.055), 0, 0, true)); }); G.add(mark);
    P.rate = function () { return P.d; };
    P.eased = function (dt, k, to) {
      var own = (seenT * 0.028) % 1, goal = P.m < 0 ? 0 : AT / Lt - (rowAt[P.m] + 0.5) / 8 - own, e = goal - shift;
      e -= Math.round(e); shift = to(shift, shift + e);
    };
    return { add: G, still: 4.2, play: P, hit: [[D.children[needles[0].at], 0], [D.children[needles[1].at], 1]],
      len: 7, steps: [[0, 1.6], [2.9, 4.6]], pins: [[G, -0.42, 0.1, 1.55], [D, -1.62, -0.85, 0.12], [G, 1.2, 0.1, 2.75]],
      shots: [[0.3, 1.32, 0.6, 14.2, 0, 0.32], [0.35, 0.35, 1.9, 5.6, 0.12, 0.72], [-0.2, 0.95, 0.3, 6.4, 0.24, 0.3], [0.6, 0.25, 2.6, 4.4, 0.44, 0.62]],
      tick: function (t) {
        var who = sm(seg((t % 7), 2.9, 3.2)) * (1 - sm(seg((t % 7), 6.6, 7))), l = 0.8 - 0.1 * Math.sin(t * 0.12), r = 0.56 + 0.1 * Math.sin(t * 0.12);
        reels[0].pack.scale.set(l, l, 1); reels[1].pack.scale.set(r, r, 1);
        reels[0].sp.rotation.z = -t * 0.9 / l; reels[1].sp.rotation.z = -t * 0.9 / r;
        needles.forEach(function (q) { var on = (q.k ? who : 1 - who) * P.a + P.w[q.k] + P.w[2] + 0.35 * P.w[3] + 0.75 * P.w[4], a = 0.16 + on * (0.42 + 0.2 * Math.abs(Math.sin(t * 5.1 + q.k)) + 0.14 * Math.sin(t * 11.3)); q.n.rotation.z = lerp(0.72, -0.72, c01(a)); });
        seenT = t; paper.offset.y = (t * 0.028 + shift) % 1;
        mark.visible = P.a < 0.98; mark.scale.set(1.3 - 0.3 * (1 - P.a), 1, 1.3 - 0.3 * (1 - P.a)); mm.emissiveIntensity = 0.9 * (1 - P.a);
      } };
  };

  S.context = function (K) {
    var W = K.words, G = new T.Group(), i;
    /* a speech bubble: a solid slab with a tail */
    function bubble(w, h, flip) {
      var r = 0.42, s = new T.Shape(), x = w / 2, y = h / 2, f = flip ? -1 : 1, p = [];
      function pt(a, b) { p.push([a * f, b]); }
      function arc(cx, cy, a0) { for (var q = 0; q <= 10; q++) { var a = a0 + PI / 2 * q / 10; pt(cx + Math.cos(a) * r, cy + Math.sin(a) * r); } }
      arc(x - r, -y + r, -PI / 2); arc(x - r, y - r, 0); arc(-x + r, y - r, PI / 2); arc(-x + r, -y + r, PI);
      pt(-x + 0.62, -y); pt(-x + 0.5, -y - 0.5); pt(-x + 1.2, -y);
      if (flip) { p.reverse(); }
      p.forEach(function (q, k) { s[k ? "lineTo" : "moveTo"](q[0], q[1]); }); s.closePath();
      return extrude(s, 0.62, 0.1, 6);
    }
    var side = [[-1.92, 0.34, 0], [1.92, -0.34, 1]].map(function (q) {
      var bad = q[2], g = K.group(q[0], 2.03, -0.35), m = bad ? K.phys(0xb42a40, 0.3, 0, { clearcoat: 0.9, clearcoatRoughness: 0.12 }) : K.ivory;
      g.rotation.y = q[1];
      g.add(K.mesh(bubble(3.3, 2.25, bad), m));
      var ink = bad ? "#ffffff" : "#1b1f24", soft = bad ? "rgba(255,255,255,.42)" : "rgba(27,31,36,.24)";
      var face = K.decal(3.0, 2.0, tex(960, 640, function (x, w) {
        x.textBaseline = "middle"; x.fillStyle = ink; x.font = K.font(46, 600); x.fillText(bad ? W.anger : W.everyday, 44, 66);
        x.fillStyle = soft; [[44, 168, 520], [590, 168, 250], [44, 546, 300], [370, 546, 420]].forEach(function (l) { rr(x, l[0], l[1] - 14, l[2], 28, 14); x.fill(); });
        x.fillStyle = bad ? "#ffffff" : "#1b1f24"; rr(x, 44, 232, w - 88, 252, 56); x.fill();
        x.fillStyle = bad ? "#a8203a" : "#7fe6b2"; x.font = "700 176px 'Noto Sans Bengali','Nirmala UI','Bangla Sangam MN',sans-serif"; x.textAlign = "center"; x.fillText(W.word, w / 2, 372);
      })); face.position.z = 0.314; if (!bad) { face.material.map.userData.flip = "dark"; } g.add(face);
      /* the tone of voice: calm or sharp */
      var tp = []; for (i = 0; i <= 60; i++) { var u = i / 60, k = Math.sin(u * PI); tp.push(new T.Vector3((u - 0.5) * 2.3, bad ? k * 0.34 * (i % 4 === 1 ? 1 : i % 4 === 3 ? -1 : 0) * (0.6 + 0.4 * rnd(i)) : k * 0.13 * Math.sin(u * PI * 6), 0)); }
      var tone = K.mesh(new T.TubeGeometry(new T.CatmullRomCurve3(tp, false, "catmullrom", bad ? 0.05 : 0.5), 240, 0.045, 10), bad ? K.lit(RED, 0.6) : K.mint, 0, 1.62, 0); tone.userData.plain = true; g.add(tone);
      /* the final label, hung from the bubble */
      var lab = K.tag(bad ? W.insult : W.neutral, bad ? K.phys(RED, 0.32, 0, { clearcoat: 0.8, emissive: RED, emissiveIntensity: 0.15 }) : K.mint, bad ? "#2a040a" : INK, 0.46);
      lab.position.set(q[0] * 1.02, 0.25, 1.15); lab.rotation.set(-0.12, q[1] * 0.7, 0); G.add(g, lab);
      return { g: g, tone: tone, lab: lab, x: q[0] };
    });
    /* the magnifier */
    var M = new T.Group(), rimM = K.alu.clone(), glassM = new T.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.02, transparent: true, opacity: 0.13, clearcoat: 1, clearcoatRoughness: 0.02, depthWrite: false });
    M.add(K.mesh(lathe([[0.86, -0.1], [0.96, -0.1], [1.0, -0.05], [1.0, 0.05], [0.96, 0.1], [0.86, 0.1], [0.84, 0], [0.86, -0.1]], 80).rotateX(PI / 2), rimM), K.mesh(new T.SphereGeometry(1.9, 48, 12, 0, PI * 2, 0, 0.465).rotateX(PI / 2).translate(0, 0, -1.7), glassM, 0, 0, 0, true));
    var ring = K.mesh(new T.TorusGeometry(0.985, 0.022, 10, 80), K.lit(MINT, 1), 0, 0, 0.09, true); M.add(ring);
    var hd = new T.Group(); hd.rotation.z = 0.62; hd.add(K.mesh(new T.CylinderGeometry(0.075, 0.09, 0.3, 24), K.alu, 0, -1.12, 0), K.mesh(lathe([[0, -1], [0.1, -1], [0.17, -0.94], [0.18, -0.6], [0.14, -0.2], [0.13, 0], [0, 0]], 32), K.black, 0, -1.25, 0), K.mesh(new T.CylinderGeometry(0.135, 0.135, 0.06, 32), K.mint, 0, -1.27, 0)); M.add(hd);
    G.add(M);
    var gc = new T.Color(MINT), rc = new T.Color(RED), P = player(2, 0);
    P.chose = function (m) { if (m >= 0) { P.turn(m); } };
    P.turned = function (v) { P.m = v < 0.5 ? 0 : 1; };
    return { add: G, still: 1.2, play: P, hit: [[M, -1, [[-1.62, 1.98, 1.28], [1.72, 1.98, 1.28], G]], [side[0].g, 0], [side[1].g, 1]],
      len: 9, steps: [[0, 1.4], [2.6, 5.4], [7.4, 8.9]], pins: [[side[0].g, -1.2, 1.0, 0.32], [side[1].g, 1.2, 1.0, 0.32], [side[1].lab, 0.3, -0.12, 0.1]], look: [1.4, 5.4, 5.4],
      shots: [[0, 1.62, 0.1, 13.2, 0, 0.17], [-1.85, 1.95, 0, 6.8, 0.1, 0.12], [1.85, 1.95, 0, 6.8, -0.1, 0.12], [0, 0.85, 0.7, 7.4, 0.12, 0.2]],
      tick: function (t) {
        var c = t % 9, r = lerp(P.d, sm(seg(c, 2.6, 4)) * (1 - sm(seg(c, 7.4, 8.8))), P.a), x = lerp(-1.62, 1.72, r), mv = Math.sin(r * PI);
        M.position.set(x, 1.98 + 0.28 * mv + 0.04 * Math.sin(t * 1.3), 1.28 + 0.3 * mv); M.rotation.set(-0.04, lerp(0.22, -0.2, r), Math.sin(t * 0.9) * 0.02 - mv * 0.12);
        ring.material.color.copy(gc).lerp(rc, r); ring.material.emissive.copy(ring.material.color); glassM.color.copy(ring.material.color).lerp(new T.Color(0xffffff), 0.6);
        side.forEach(function (s, k) {
          var on = k ? r : 1 - r;
          s.g.position.y = 2.03 + 0.05 * Math.sin(t * 1.1 + k * 2); s.g.position.z = -0.35 + 0.22 * on; s.g.rotation.z = k ? on * 0.012 * Math.sin(t * 26) : 0;
          s.tone.scale.y = 1 + (k ? 0.35 * Math.sin(t * 13) * on : 0.3 * Math.sin(t * 2)); s.lab.scale.setScalar(0.94 + 0.12 * on); s.lab.position.y = 0.25 + 0.07 * on;
        });
      } };
  };

  S.voice = function (K) {
    var W = K.words, G = new T.Group(), M = new T.Group(), i;
    /* a large-diaphragm studio microphone in its shock mount */
    M.position.set(-2.15, 0, 0); M.rotation.y = 0.35; G.add(M);
    var mic = K.group(0, 2.72, 0); mic.rotation.z = -0.1; M.add(mic);
    var wire = tex(64, 64, function (x) { x.clearRect(0, 0, 64, 64); x.strokeStyle = "#ffffff"; x.lineWidth = 15; x.beginPath(); x.moveTo(0, 0); x.lineTo(64, 64); x.moveTo(64, 0); x.lineTo(0, 64); x.moveTo(-32, 32); x.lineTo(32, 96); x.moveTo(32, -32); x.lineTo(96, 32); x.stroke(); }, true);
    wire.repeat.set(44, 20);
    var grille = [[0, 1.02], [0.24, 1.0], [0.42, 0.93], [0.54, 0.8], [0.58, 0.62], [0.58, 0.02]];
    mic.add(K.mesh(lathe(grille, 72), new T.MeshPhysicalMaterial({ color: 0xd5d9dd, metalness: 1, roughness: 0.28, map: wire, alphaTest: 0.45, side: T.DoubleSide })), K.mesh(lathe(grille.map(function (q) { return [q[0] * 0.93, q[1] * 0.97]; }), 48), K.rubber),
      K.mesh(new T.CylinderGeometry(0.34, 0.34, 0.12, 48).rotateX(PI / 2), K.brass, 0, 0.52, 0),
      K.mesh(lathe([[0.6, 0.06], [0.62, 0.03], [0.62, -0.05], [0.6, -0.08], [0.58, -0.08]], 72), K.alu),
      K.mesh(lathe([[0.58, -0.08], [0.59, -0.3], [0.585, -1.1], [0.56, -1.3], [0.46, -1.42], [0.24, -1.46], [0, -1.46]], 72), K.phys(0xcdbb98, 0.3, 1)), K.mesh(new T.TorusGeometry(0.59, 0.016, 10, 72).rotateX(PI / 2), K.mint, 0, -0.98, 0));
    var led = K.mesh(new T.SphereGeometry(0.05, 20, 14), K.lit(MINT, 1.6), 0, -0.3, 0.58, true); mic.add(led); var lg = K.glow(MINT, 0.6, 0.5); lg.position.set(0, -0.3, 0.68); mic.add(lg);
    [-0.28, -1.0].forEach(function (y) { mic.add(K.mesh(new T.TorusGeometry(0.92, 0.035, 14, 80).rotateX(PI / 2), K.black, 0, y, 0)); });
    for (i = 0; i < 12; i++) { var a = i * PI / 6, up = i % 2, c = new T.LineCurve3(new T.Vector3(Math.cos(a) * 0.9, up ? -0.28 : -1.0, Math.sin(a) * 0.9), new T.Vector3(Math.cos(a + 0.4) * 0.6, up ? -0.78 : -0.5, Math.sin(a + 0.4) * 0.6)); mic.add(K.mesh(new T.TubeGeometry(c, 1, 0.017, 6), K.rubber)); }
    [0, 1, 2, 3].forEach(function (k) { var q = k * PI / 2 + PI / 4; mic.add(K.mesh(new T.CylinderGeometry(0.025, 0.025, 0.74, 10), K.steel, Math.cos(q) * 0.92, -0.64, Math.sin(q) * 0.92)); });
    M.add(K.mesh(new T.CylinderGeometry(0.055, 0.055, 1.95, 24), K.alu, -1.02, 1.0, -0.1), K.mesh(rbox(0.34, 0.24, 0.24, 0.07), K.black, -1.0, 1.98, -0.1), K.mesh(lathe([[0, 0.16], [0.12, 0.16], [0.2, 0.12], [0.78, 0.09], [0.84, 0.05], [0.84, 0], [0, 0]], 64), K.graphite, -0.85, 0, 0));

    /* the desk: four criteria, four faders */
    var C = K.group(1.6, 1.02, 0.55); C.rotation.set(0.5, -0.24, 0, "YXZ"); G.add(C);
    /* its face is the xz plane, tilted to us */
    C.add(K.mesh(rbox(4.3, 0.34, 3.1, 0.13, 4), K.ivory, 0, -0.17, 0), K.mesh(rbox(4.06, 0.05, 2.86, 0.02, 2), K.matte, 0, 0.005, 0));
    var legs = K.group(1.6, 0, 0.55); legs.rotation.y = -0.24; [-1.7, 1.7].forEach(function (x) { legs.add(K.mesh(rbox(0.16, 1.3, 0.3, 0.06), K.steel, x, 0.66, -1.0)); }); G.add(legs);
    var crit = W.criteria || [], names = tex(1300, 130, function (x, w) { x.fillStyle = "#e4e8e5"; x.font = K.font(37, 500); x.textAlign = "center"; crit.forEach(function (s, k) { x.fillText(s, (k + 0.5) * w / 4, 74); }); });
    names.userData.flip = "light"; var nd = K.decal(4.0, 0.4, names); nd.rotation.x = -PI / 2; nd.position.set(0, 0.033, 1.2); C.add(nd);
    var ch = [0, 1, 2, 3].map(function (k) {
      var x = (k - 1.5) * 1.0, leds = [], cap = K.group(x - 0.12, 0.1, 0, K.mesh(rbox(0.36, 0.2, 0.52, 0.06, 3), K.alu), K.mesh(rbox(0.365, 0.02, 0.05, 0.01, 1), K.mint, 0, 0.095, 0));
      C.add(K.mesh(rbox(0.07, 0.03, 1.72, 0.015, 1), K.black, x - 0.12, 0.03, 0.02), cap);
      for (i = 0; i < 10; i++) { var m = K.lit(i > 8 ? 0xb9ffd9 : MINT, 0.1), l = K.mesh(rbox(0.14, 0.035, 0.115, 0.02, 1), m, x + 0.27, 0.035, 0.8 - i * 0.172, true); C.add(l); leds.push(m); }
      return { cap: cap, leds: leds };
    });
    /* guideline adherence, on a small round display */
    var A = K.group(2.35, 2.95, -1.35); A.rotation.y = -0.34; G.add(A);
    A.add(K.mesh(lathe([[0, 0.1], [0.92, 0.1], [1.0, 0.06], [1.02, 0], [1.0, -0.12], [0, -0.14]], 72).rotateX(PI / 2), K.graphite), K.mesh(new T.CylinderGeometry(0.06, 0.06, 1.6, 20), K.alu, 0, -1.75, -0.05));
    function dial(big, small) { return function (x) { x.clearRect(0, 0, 512, 512); x.textAlign = "center"; x.fillStyle = "#f3f6f4"; x.font = K.font(132, 400, "serif"); x.fillText(big, 256, 282); x.fillStyle = "#aeb6b2"; x.font = K.font(35, 500); String(small || "").split("\n").forEach(function (l, k) { x.fillText(l, 256, 336 + k * 42); }); }; }
    var face = tex(512, 512, dial(W.score, W.scoreOf)), gd = K.decal(1.5, 1.5, face); gd.position.z = 0.104; gd.material.map.userData.flip = "light"; A.add(gd);
    A.add(K.mesh(new T.TorusGeometry(0.84, 0.035, 10, 80), K.black, 0, 0, 0.1, true));
    var arc = new T.TorusGeometry(0.84, 0.042, 12, 160, PI * 2), arcM = K.mesh(arc, K.lit(MINT, 0.9), 0, 0, 0.105, true), full = arc.index.count; arcM.rotation.z = PI / 2; arcM.scale.x = -1; arcM.material.side = T.DoubleSide; A.add(arcM);
    /* the faders in the visitor's hands: each keeps its own level, and the dial shows the mean of the four instead of the project's figure */
    var ledC = new T.Color(MINT), P = player(4, 1), want = [1, 1, 1, 1], lv = [1, 1, 1, 1], shown = "";
    P.chose = function (m) { if (m < 0) { want = [1, 1, 1, 1]; } else { P.v = want[m]; } };
    P.turned = function (v) { if (P.m < 0) { P.set(0); } want[P.m] = v; };
    P.mean = function () { return (want[0] + want[1] + want[2] + want[3]) / 4; };
    P.eased = function (dt, k, to) { lv = lv.map(function (q, i) { return to(q, want[i]); }); };
    function label() { /* redrawn only when its number changes */
      var own = P.a > 0.5, s = own ? "" : Math.round((lv[0] + lv[1] + lv[2] + lv[3]) * 25) + "%";
      if (s === shown) { return; }
      shown = s; dial(own ? W.score : s, own ? W.scoreOf : W.yours)(face.image.getContext("2d")); face.needsUpdate = true;
    }
    return { add: G, still: 5.2, play: P, hit: ch.map(function (q, k) { var x = (k - 1.5) - 0.12; return [q.cap, k, [[x, 0.1, 0.62], [x, 0.1, -0.56], C]]; }),
      len: 10, steps: [[0, 1.5], [1.55, 2.25], [2.3, 3], [3.05, 4], [4.2, 5.6]], pins: [[C, -1.2, 0.05, 1.25], [C, -1.62, 0.2, -0.56], [A, 0.62, 0.62, 0.1]],
      shots: [[0.3, 1.62, 0, 14, 0, 0.26], [1.6, 1.1, 0.5, 6.8, -0.14, 0.46], [0.5, 1.0, 0.7, 4.7, 0.05, 0.55], [2.3, 2.75, -1.2, 5.4, -0.26, 0.1]],
      tick: function (t) {
        var c = t % 10, out = 1 - sm(seg(c, 9.2, 9.9));
        ch.forEach(function (q, k) {
          var on = lerp(lv[k], settle(seg(c, 0.5 + k * 0.75, 1.7 + k * 0.75)) * out, P.a), lvl = on * (8.6 + 1.3 * Math.sin(t * (6 + k) + k * 2) * Math.abs(Math.sin(t * 1.7 + k)));
          q.cap.position.z = lerp(0.62, -0.56, on); q.cap.position.y = 0.1 + 0.07 * P.w[k]; q.cap.scale.setScalar(1 + 0.12 * P.w[k]);
          q.leds.forEach(function (m, j) { var l = c01(lvl - j); m.emissiveIntensity = lerp(0.02, 1.1, l); m.color.setHex(0x1b2a24).lerp(ledC, l); }); /* worked out from the time alone, so any moment can be sought */
        });
        label();
        arc.setDrawRange(0, Math.floor(full * lerp((lv[0] + lv[1] + lv[2] + lv[3]) / 4, sm(seg(c, 0.6, 4.4)) * out, P.a) / 3) * 3);
        led.material.emissiveIntensity = 1.2 + 0.8 * Math.sin(t * 6) * Math.sin(t * 2.3); lg.material.opacity = 0.25 + 0.12 * led.material.emissiveIntensity;
        mic.rotation.x = Math.sin(t * 0.8) * 0.012;
      } };
  };

  S.dataset = function (K) {
    var W = K.words, G = new T.Group(), i;
    G.rotation.y = -0.42;
    /* small made-up pictures */
    function pic(k) {
      return tex(320, 240, function (x, w, h) {
        var sky = [["#f7c58a", "#e5785a"], ["#a8d8ea", "#5f9fc0"], ["#c9b9f5", "#7a66c9"], ["#bfeed6", "#58ab86"], ["#ffd9b3", "#d88b57"], ["#9ec7e8", "#466f9e"]][k % 6], g = x.createLinearGradient(0, 0, 0, h);
        g.addColorStop(0, sky[0]); g.addColorStop(1, sky[1]); x.fillStyle = g; x.fillRect(0, 0, w, h);
        function hills(y, a, c, p) { x.fillStyle = c; x.beginPath(); x.moveTo(0, h); for (var q = 0; q <= w; q += 8) { x.lineTo(q, y + Math.sin(q * 0.018 + p) * a + Math.sin(q * 0.043 + p * 2) * a * 0.4); } x.lineTo(w, h); x.fill(); }
        if (k === 0) { x.fillStyle = "#fff1d2"; x.beginPath(); x.arc(220, 88, 30, 0, 7); x.fill(); hills(142, 18, "#a5503f", 1); hills(178, 14, "#5f2d33", 3); }
        if (k === 1) { x.fillStyle = "#3f86a5"; x.fillRect(0, 146, w, 94); x.fillStyle = "rgba(255,255,255,.35)"; for (i = 0; i < 12; i++) { x.fillRect(rnd(i) * 280, 156 + rnd(i + 9) * 74, 40, 3); } x.fillStyle = "#33251f"; x.beginPath(); x.moveTo(84, 160); x.quadraticCurveTo(160, 206, 244, 154); x.lineTo(226, 178); x.quadraticCurveTo(160, 206, 104, 180); x.fill(); x.fillStyle = "#f4ead6"; x.beginPath(); x.moveTo(164, 160); x.lineTo(164, 62); x.lineTo(222, 154); x.fill(); }
        if (k === 2) { [[14, 96, 48], [66, 60, 42], [112, 116, 54], [170, 44, 50], [224, 90, 40], [268, 70, 44]].forEach(function (b, n) { x.fillStyle = n % 2 ? "#3b2f78" : "#4c3d94"; x.fillRect(b[0], b[1], b[2], h); x.fillStyle = "#ffe0a0"; for (i = 0; i < 12; i++) { if (rnd(i + n * 20) > 0.45) { x.fillRect(b[0] + 8 + (i % 3) * 12, b[1] + 14 + Math.floor(i / 3) * 24, 6, 10); } } }); }
        if (k === 3) { hills(168, 10, "#2f7a5b", 0); x.strokeStyle = "#1f5a42"; x.lineWidth = 8; x.beginPath(); x.moveTo(160, 220); x.quadraticCurveTo(156, 130, 170, 44); x.stroke(); x.fillStyle = "#2c8a63"; for (i = 0; i < 6; i++) { x.save(); x.translate(160 + i, 190 - i * 25); x.rotate(i % 2 ? -0.6 : 0.6); x.beginPath(); x.ellipse(i % 2 ? 46 : -46, 0, 46, 15, 0, 0, 7); x.fill(); x.restore(); } }
        if (k === 4) { hills(150, 8, "#8b5d3b", 2); x.fillStyle = "#3a3f46"; x.beginPath(); x.moveTo(140, 146); x.lineTo(180, 146); x.lineTo(290, 240); x.lineTo(30, 240); x.fill(); x.fillStyle = "#f4ead6"; x.fillRect(157, 156, 5, 16); x.fillRect(154, 184, 9, 24); x.fillStyle = "#2b8f5d"; rr(x, 196, 118, 62, 48, 10); x.fill(); x.fillStyle = "#17222a"; x.fillRect(204, 126, 46, 18); x.fillStyle = "#111"; x.beginPath(); x.arc(208, 168, 9, 0, 7); x.arc(246, 168, 9, 0, 7); x.fill(); }
        if (k > 4) { /* a person: the face is what gets masked */
          x.fillStyle = k % 2 ? "#28394d" : "#7a3f33"; rr(x, 84, 172, 152, 120, 56); x.fill(); x.fillStyle = "#c4916d"; x.fillRect(142, 140, 36, 44); x.beginPath(); x.ellipse(160, 112, 42, 52, 0, 0, 7); x.fill(); x.fillStyle = "#1c1512"; x.beginPath(); x.ellipse(160, 82, 47, 34, 0, PI, 0); x.fill(); x.fillRect(113, 80, 10, 34); x.fillRect(197, 80, 10, 34);
        }
      });
    }
    var pics = [0, 1, 2, 3, 4, 5, 6].map(pic);
    /* the tray */
    G.add(K.mesh(rbox(5.1, 0.3, 3.9, 0.13, 4), K.graphite, -0.75, 0.15, 0.1), K.mesh(rbox(4.86, 0.04, 3.66, 0.02, 2), K.black, -0.75, 0.295, 0.1));
    var tiles = [], tg = rbox(1.1, 0.13, 0.84, 0.05, 3), order = [0, 5, 2, 3, 1, 4, 6, 0, 3, 5, 2, 1, 4, 3, 6, 0];
    var mask = tex(120, 120, function (x) { for (i = 0; i < 36; i++) { var v = 60 + Math.floor(rnd(i + 3) * 120); x.fillStyle = "rgb(" + v + "," + Math.floor(v * 0.86) + "," + Math.floor(v * 0.76) + ")"; x.fillRect((i % 6) * 20, Math.floor(i / 6) * 20, 20, 20); } });
    var frameM = K.lit(MINT, 0.9);
    function tile(k) { /* a thick print; a person's face gets a solid mask and a box */
      var g = new T.Group(), d = K.decal(1.0, 0.74, pics[k], true); d.rotation.x = -PI / 2; d.position.y = 0.067; g.add(K.mesh(tg, K.ivory), d);
      if (k > 4) {
        var mk = K.mesh(rbox(0.33, 0.09, 0.37, 0.02, 1), K.phys(0xffffff, 0.5), 0, 0.105, -0.05), mt = K.decal(0.31, 0.35, mask, true), bx = K.bbox(0.42, 0.14, 0.46, frameM, 0.02); mt.rotation.x = -PI / 2; mt.position.set(0, 0.152, -0.05); bx.position.set(0, 0.12, -0.05);
        var mg = K.group(0, 0, 0, mk, mt, bx); g.add(mg); g.userData.mask = mg;
      }
      return g;
    }
    order.forEach(function (k, n) { var g = tile(k), cx = n % 4, cz = Math.floor(n / 4); g.userData.p = [-0.75 + (cx - 1.5) * 1.18, 0.385, 0.1 + (cz - 1.5) * 0.9]; g.userData.at = rnd(n + 2) * 0.55; g.userData.stay = (cx + cz) % 2 === 0; G.add(g); tiles.push(g); });
    /* the scan bar that checks the composite */
    var bar = K.group(0, 0.62, 0.1, K.mesh(rbox(0.05, 0.05, 3.7, 0.02, 1), K.lit(MINT, 1.3), 0, 0, 0, true)), sheet = new T.Mesh(new T.PlaneGeometry(0.5, 3.6), new T.MeshBasicMaterial({ color: MINT, transparent: true, opacity: 0.1, depthWrite: false, side: T.DoubleSide })); sheet.rotation.y = PI / 2; sheet.position.y = -0.18; sheet.rotation.order = "YXZ"; bar.add(sheet);
    [-1, 1].forEach(function (s) { bar.add(K.mesh(rbox(0.26, 0.4, 0.14, 0.05), K.alu, 0, -0.1, s * 1.9)); }); G.add(bar);
    /* the finished composites, stacked */
    var st = K.group(3.05, 0, 0.35), sg = rbox(1.5, 0.055, 1.9, 0.024, 2), comp = tex(480, 608, function (x, w, h) { x.fillStyle = "#f4f0e5"; x.fillRect(0, 0, w, h); order.slice(0, 12).forEach(function (k, n) { x.drawImage(pics[k].image, 20 + (n % 3) * 150, 20 + Math.floor(n / 3) * 145, 140, 133); if (k > 4) { x.drawImage(mask.image, 20 + (n % 3) * 150 + 48, 20 + Math.floor(n / 3) * 145 + 32, 46, 52); } }); }), sheets = [];
    for (i = 0; i < 22; i++) { var e = K.mesh(sg, i % 5 === 3 ? K.mint : K.ivory, (rnd(i) - 0.5) * 0.07, 0.03 + i * 0.058, (rnd(i + 40) - 0.5) * 0.07); e.rotation.y = (rnd(i + 80) - 0.5) * 0.09; st.add(e); }
    for (i = 0; i < 2; i++) { var sh = K.group(0, 0, 0, K.mesh(sg, K.ivory)), cd = K.decal(1.4, 1.78, comp, true); cd.rotation.x = -PI / 2; cd.position.y = 0.03; sh.add(cd); st.add(sh); sheets.push(sh); }
    G.add(st);
    var lab = K.tag(W.weekly, K.mint, INK, 0.36); lab.position.set(3.05, 0.2, 1.78); lab.rotation.x = -0.3; G.add(lab);
    /* the scan bar in the visitor's hands: it masks every face it has passed. A tile under the pointer rises */
    var P = player(3, 1), lift = tiles.map(function () { return 0; }), at = -1;
    P.chose = function (m) { if (m === 1) { P.d = 0; P.turn(1); } else if (m >= 0) { P.v = m ? 1 : 0; } };
    P.turned = function () { P.m = 1; };
    P.count = function (v) { var x = lerp(-3.05, 1.55, v); return tiles.filter(function (g) { return g.userData.mask && x > g.userData.p[0] + 0.02; }).length; };
    P.eased = function (dt, k, to) { lift = lift.map(function (q, i) { return to(q, i === at ? 1 : 0); }); };
    function over(ray) {
      var h = ray.intersectObjects(tiles, true)[0], o = h && h.object, was = at;
      while (o && tiles.indexOf(o) < 0) { o = o.parent; }
      at = o ? tiles.indexOf(o) : -1;
      return at >= 0 || was >= 0;
    }
    return { add: G, still: 3.05, play: P, over: over, hit: [[bar, 1, [[-3.05, 0.62, 0.1], [1.55, 0.62, 0.1], G]], [st, 2]],
      len: 9, steps: [[0, 3.4], [4, 5.9], [6.4, 7.6]], pins: [[G, -2.4, 0.5, -0.9], [tiles[5], 0, 0.2, 0], [st, 0.55, 1.46, -0.55]], look: [3.4, 5.9, 7.6],
      shots: [[0.5, 0.35, 0.4, 13.8, 0, 0.62], [-1.2, 0.5, 0.2, 7, -0.16, 0.72], [-0.7, 0.45, 0.3, 4.4, 0, 0.82], [2.7, 0.65, 1.5, 6, 0.2, 0.42]],
      tick: function (t) {
        var c = t % 9, own = P.a, loop = P.s % 5.4, c0 = loop < 4 ? loop : 7.7 + loop - 4, w0 = P.w[0], b = seg(c, 4, 6.1), hand = lerp(-3.05, 1.55, P.d);
        function fall(g, q) { var a = g.userData.at; return g.userData.stay ? 0 : Math.max(1 - settle(seg(q, a * 5, a * 5 + 1.25)), Math.pow(seg(q, 7.7 + a * 0.6, 8.5 + a * 0.9), 2)); } /* every other tile stays, so the tray is never empty */
        tiles.forEach(function (g, i) {
          var p = g.userData.p, a = g.userData.at, h = fall(g, c) * own + fall(g, c0) * w0, m = g.userData.mask;
          g.position.set(p[0], p[1] + Math.max(-0.02, h) * 2.3 + 0.42 * lift[i], p[2]); g.rotation.set(h * 0.35 + 0.32 * lift[i], 0, h * 0.5 * (a > 0.28 ? 1 : -1)); g.scale.setScalar((1 - 0.75 * sm(seg(h, 0.45, 1))) * (1 + 0.16 * lift[i]));
          if (m) { var on = settle(seg(c, 4.1 + (p[0] + 3) * 0.34, 4.7 + (p[0] + 3) * 0.34)); if (t === 3.05) { on = 1; } on = on * own + sm(seg(hand, p[0] - 0.2, p[0] + 0.25)) * P.w[1] + P.w[2]; m.scale.set(1, Math.max(0.001, on), 1); m.visible = on > 0.01; }
        });
        bar.position.x = lerp(-3.05, 1.55, sm(b)) * own + hand * (1 - own); bar.children[1].visible = (b > 0 && b < 1 && own > 0.5) || P.w[1] > 0.5;
        sheets.forEach(function (s, k) { var q = k ? settle(seg(c, 6.4, 7.5)) * own + settle(seg(P.s % 3.2, 0.25, 1.35)) * P.w[2] : 1; s.position.set(0, 1.31 + k * 0.058 + (1 - q) * 1.3, 0); s.rotation.y = k ? 0.05 + (1 - q) * 0.5 : -0.04; s.visible = q > 0.02; s.scale.setScalar(k ? sm(q * 3) || 0.001 : 1); });
      } };
  };

  /* =========================================================================================================================
     the objects beside the sections after the projects (and in the headers of the inner pages): results, quality layers, tools,
     roles, degrees and certificates. Their words, logos and counts come from js/content.js through K.words.sets (setData in js/main.js), so a new
     role, skill, degree or certificate appears here by itself. A logo that cannot be read (a page opened by double-click) leaves
     its letters.
     ========================================================================================================================= */
  function pic(K, src) { return src && K.words.sets.img[src] || null; }
  /* draws a picture into a box without stretching it */
  function fit(x, im, a, b, w, h) { var iw = im.naturalWidth || 100, ih = im.naturalHeight || 100, k = Math.min(w / iw, h / ih); x.drawImage(im, a + (w - iw * k) / 2, b + (h - ih * k) / 2, iw * k, ih * k); }
  function lines(x, text, w, max) {
    var out = [], l = "";
    text.split(" ").forEach(function (t) { var n = l ? l + " " + t : t; if (l && x.measureText(n).width > w) { out.push(l); l = t; } else { l = n; } });
    out.push(l);
    if (out.length > max) { out = out.slice(0, max); out[max - 1] = out[max - 1].replace(/\W*$/, "") + "…"; }
    return out;
  }

  /* the results: a chart for each of them, every one drawn to the scale of its own number (impact.items in content.js: value, shape).
       steps    ten steps of 10%, climbing to the line at 100%
       ring     a gauge that closes at 100%, with a hundred beads around it
       spiral   a stair that winds up from 0, one step for every hundred
       dots     a round field, one dot for every ten; the rings on it are the thousands, and an arm sweeps over it
     One scene serves all the tiles: part(n) says which chart is drawn next. roll(n, build) sends a wave along the scale of chart n, as its
     number rolls over; with build it fills up from 0 */
  S.figures = function (K) {
    var L = K.words.sets.figures, G = new T.Group(), COL = [0x3fdc95, 0x2fc9bd, 0xffa53d, 0xff5a72], SH = ["steps", "ring", "spiral", "dots"], at = 0, tone = new T.Color(COL[0]), dum = new T.Object3D(), ca = new T.Color(), off = new T.Color(0x2b3439);
    var deck = K.phys(0x12171b, 0.3, 0.5, { clearcoat: 1, clearcoatRoughness: 0.12 }), pale = K.lit(0xf6f3ea, 0.55), rule = K.lit(0xf6f3ea, 0.55); /* rule: lines that stand against the page, so they follow the theme */
    function num(v) { return parseFloat(String(v).replace(/[^\d.]/g, "")) || 0; }
    function kilo(n) { return n / 1000 + "k"; }
    /* many bodies of one kind. floor: rods that slide up out of the base; what is still inside it (below floor) is not drawn */
    function many(geo, n, floor) {
      var m = new T.MeshPhysicalMaterial({ roughness: 0.28, metalness: 0.05, clearcoat: 0.9, clearcoatRoughness: 0.15 }), q = new T.InstancedMesh(geo, m, n);
      if (floor) { cut(m, floor, true); }
      q.instanceColor = new T.InstancedBufferAttribute(new Float32Array(n * 3), 3); q.castShadow = q.receiveShadow = true; q.frustumCulled = false;
      return q;
    }
    function cut(m, floor, inst) {
      m.onBeforeCompile = function (s) {
        s.vertexShader = s.vertexShader.replace("void main() {", "varying float vUp;\nvoid main() {").replace("#include <project_vertex>", "#include <project_vertex>\nvUp = (" + (inst ? "instanceMatrix" : "modelMatrix") + " * vec4(transformed, 1.0)).y;");
        s.fragmentShader = s.fragmentShader.replace("void main() {", "varying float vUp;\nvoid main() {\nif (vUp < " + floor.toFixed(3) + ") discard;");
      };
      m.customProgramCacheKey = function () { return "cut" + floor + inst; };
    }
    function put(q, i, c, k, glow) { dum.updateMatrix(); q.setMatrixAt(i, dum.matrix); ca.set(c).multiplyScalar(k); if (glow > 0) { ca.addScalar(glow); } q.setColorAt(i, ca); }
    function sent(q) { q.instanceMatrix.needsUpdate = q.instanceColor.needsUpdate = true; }
    function near(s, x, z) { return s.p.k * Math.exp(-(Math.pow(x - s.p.x, 2) + Math.pow(z - s.p.z, 2)) * 1.6); }
    /* how far the place u (0 to 1) on a scale has filled, and the wave that passes it. s.a: seconds since the roll began */
    function full(s, u) { return s.build ? sm(seg(s.a, 0.05 + u * 0.95, 0.4 + u * 0.95)) : 1; }
    function wave(s, u) { return s.a < 3 ? Math.exp(-Math.pow((s.a - 0.2 - u * 0.95) * 5.5, 2)) : 0; }

    var MAKE = {
      steps: function (g, q, c) {
        var H = 2.7, B = 0.3, n = 10, pct = Math.min(100, num(q.v)) / 100, i, bars = many(rbox(0.43, 3.1, 1.0, 0.1, 3), n, B), edge = K.lit(c, 0.9), dash = [], top = K.tag("100%", pale, INK, 0.46);
        g.add(K.mesh(rbox(5.7, B, 1.62, 0.14, 4), deck, 0, B / 2, 0), K.mesh(rbox(5.73, 0.035, 1.65, 0.016, 2), edge, 0, 0.16, 0, true), bars);
        /* the scale: a post with a notch every 10%, and the line at 100% */
        g.add(K.mesh(new T.CylinderGeometry(0.03, 0.03, H, 16), K.steel, -2.68, B + H / 2, -0.62));
        for (i = 1; i <= n; i++) { g.add(K.mesh(rbox(i % 5 ? 0.13 : 0.24, 0.035, 0.035, 0.012, 1), rule, -2.68 + (i % 5 ? 0.065 : 0.12), B + H * i / n, -0.62, true)); }
        for (i = 0; i < 15; i++) { dash.push(K.mesh(new T.CapsuleGeometry(0.026, 0.17, 4, 10).rotateZ(PI / 2), rule, -2.42 + i * 0.36, B + H, -0.62, true)); g.add(dash[i]); }
        top.position.set(-2.1, B + H + 0.36, -0.62); g.add(top);
        return { tilt: 0.3, room: [[-2.9, 0, 0.8], [2.9, 0, 0.8], [-2.9, 3.6, -0.62], [2.9, 3.15, -0.62], [2.9, 0, -0.8]], y: 0.5, sway: 0.09, tick: function (s) {
          for (i = 0; i < n; i++) {
            var u = (i + 1) / n, on = u <= pct + 0.001, f = full(s, i / n), w = wave(s, i / n), x = -2.16 + i * 0.49, e = near(s, x, 0), h = Math.max(0.05, u * H * f + (i < n - 1 ? 0.13 * w * f + 0.1 * e : 0));
            dum.rotation.set(0, 0, 0); dum.scale.setScalar(1); dum.position.set(x, B + h - 1.55, 0); put(bars, i, on && f > 0.02 ? c : off, on && f > 0.02 ? 0.34 + 0.66 * u : 1, 0.16 * w * f + 0.08 * e);
          }
          sent(bars);
          var hit = wave(s, 1); edge.emissiveIntensity = 0.75 + 0.8 * hit; top.scale.setScalar(1 + 0.16 * hit); dash.forEach(function (d, k) { d.scale.y = d.scale.z = 1 + 1.1 * wave(s, 1 - (14 - k) * 0.02); });
        } };
      },
      ring: function (g, q, c) {
        var R = 1.62, r = 0.27, Y = 2.62, n = 100, pct = Math.min(100, num(q.v)) / 100, i, uA = { value: 6.3 }, uW = { value: -9 }, m = K.phys(c, 0.26, 0.05, { clearcoat: 1, clearcoatRoughness: 0.1 }), C = K.group(0, Y, 0), beads = many(new T.SphereGeometry(0.056, 16, 12), n), tag = K.tag("100%", pale, INK, 0.5), tick = K.group(0, 0, 0.2), cap;
        m.onBeforeCompile = function (s) {
          s.uniforms.uA = uA; s.uniforms.uW = uW;
          s.vertexShader = s.vertexShader.replace("void main() {", "varying vec2 vP;\nvoid main() {\nvP = position.xy;");
          s.fragmentShader = s.fragmentShader.replace("void main() {", "varying vec2 vP;\nuniform float uA;\nuniform float uW;\nvoid main() {\nfloat turn = atan(vP.x, vP.y); if (turn < 0.0) turn += 6.2831853;\nif (turn > uA) discard;")
            .replace("#include <emissivemap_fragment>", "#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * (0.05 + 0.9 * exp(-pow((turn - uW) * 2.4, 2.0)));");
        };
        m.customProgramCacheKey = function () { return "gauge"; };
        cap = K.mesh(new T.SphereGeometry(r, 32, 20), K.phys(c, 0.26, 0.05, { clearcoat: 1 }), 0, R, 0);
        C.add(K.mesh(new T.TorusGeometry(R, r * 0.8, 24, 120), deck), K.mesh(new T.TorusGeometry(R, r, 32, 160), m), cap, beads);
        /* the seal in the middle */
        C.add(K.mesh(new T.CylinderGeometry(0.92, 0.92, 0.2, 64).rotateX(PI / 2), deck, 0, 0, 0), K.mesh(new T.TorusGeometry(0.92, 0.03, 12, 80), K.lit(c, 0.8), 0, 0, 0.06, true));
        var a = K.mesh(new T.CapsuleGeometry(0.1, 0.36, 8, 20), pale, -0.27, -0.12, 0), b = K.mesh(new T.CapsuleGeometry(0.1, 0.84, 8, 20), pale, 0.16, 0.06, 0); a.rotation.z = 0.78; b.rotation.z = -0.68; tick.add(a, b); C.add(tick);
        tag.position.set(0, R, 0.42); C.add(tag);
        g.add(C, K.mesh(new T.CylinderGeometry(0.09, 0.13, 0.42, 24), K.steel, 0, 0.42, 0), K.mesh(rbox(2.3, 0.26, 1.3, 0.12, 4), deck, 0, 0.13, 0), K.mesh(rbox(2.33, 0.035, 1.33, 0.016, 2), K.lit(c, 0.9), 0, 0.14, 0, true));
        return { tilt: 0.12, room: [[-2.2, 2.6, 0], [2.2, 2.6, 0], [0, 4.85, 0], [-1.2, 0, 0.7], [1.2, 0, 0.7]], y: 0.3, sway: 0.16, tick: function (s) {
          var go = s.build ? sm(seg(s.a, 0.05, 1.25)) : 1, w = 0, v = go * pct;
          uA.value = v > 0.999 ? 6.3 : v * PI * 2; uW.value = s.a < 1.6 ? sm(seg(s.a, 0.05, 1.25)) * 6.8 - 0.3 : -9;
          cap.position.set(Math.sin(v * PI * 2) * R, Math.cos(v * PI * 2) * R, 0); cap.visible = v < 0.999 && v > 0.004;
          for (i = 0; i < n; i++) {
            var u = i / n, on = u < v, k = u * PI * 2; w = wave(s, u);
            dum.position.set(Math.sin(k) * 2.13, Math.cos(k) * 2.13, 0); dum.rotation.set(0, 0, 0); dum.scale.setScalar(1 + 0.8 * w); put(beads, i, on ? c : off, 1, 0.3 * w);
          }
          sent(beads);
          var end = s.build ? seg(s.a, 1.1, 1.5) : 1, pop = s.a < 3 ? 0.22 * Math.exp(-Math.pow((s.a - 1.35) * 5, 2)) : 0; tag.scale.setScalar(Math.max(0.001, sm(end)) + pop); tick.scale.setScalar(Math.max(0.001, sm(end)) + pop);
        } };
      },
      spiral: function (g, q, c) {
        var N = num(q.v), n = Math.max(4, Math.min(60, Math.round(N / 100))), H = 2.75, B = 0.28, R1 = 0.72, R2 = 2.05, span = PI * 11 / 6, da = span / n, from = PI * 0.72, i, sh = new T.Shape(), geo, bars, tags = [], edge = K.lit(c, 0.9), gm = new T.MeshPhysicalMaterial({ color: c, transparent: true, opacity: 0.3, roughness: 0.2, depthWrite: false }), ghost;
        sh.absarc(0, 0, R2, 0.012, da - 0.012, false); sh.absarc(0, 0, R1, da - 0.03, 0.03, true); sh.closePath();
        geo = new T.ExtrudeGeometry(sh, { depth: 3.2, bevelEnabled: true, bevelSize: 0.02, bevelThickness: 0.035, bevelSegments: 2, curveSegments: 5 }); geo.rotateX(-PI / 2); geo.translate(0, -3.235, 0);
        bars = many(geo, n, B);
        g.add(K.mesh(new T.CylinderGeometry(2.36, 2.42, B, 96), deck, 0, B / 2, 0), K.mesh(new T.TorusGeometry(2.4, 0.02, 10, 120).rotateX(PI / 2), edge, 0, 0.15, 0, true), bars);
        /* one more step, only in outline of light: the + */
        cut(gm, B, false); ghost = new T.Mesh(geo, gm); ghost.rotation.y = from + span; g.add(ghost);
        for (i = 1; i <= Math.floor(n / 10); i++) {
          var l = K.tag(kilo(i * 1000), pale, INK, 0.5), k = from + (i * 10 - 0.5) * da; l.position.set(Math.cos(k) * 1.42, B + H * i * 10 / n + 0.36, -Math.sin(k) * 1.42); l.userData.u = i * 10 / n; g.add(l); tags.push(l);
        }
        return { tilt: 0.46, room: [[-2.45, 0, 0.4], [2.45, 0, 0.4], [0, 0, 2.4], [-0.6, 3.75, -1.4], [1.7, 3, -0.6], [0, 0, -2.4]], y: 0, sway: 0.14, tick: function (s, t) {
          for (i = 0; i < n; i++) {
            var u = (i + 1) / n, f = full(s, i / n), w = wave(s, i / n), k = from + i * da, e = near(s, Math.cos(k) * 1.5, -Math.sin(k) * 1.5), mark = (i + 1) % 10 === 0;
            dum.rotation.set(0, k, 0); dum.scale.setScalar(1); dum.position.set(0, B + Math.max(0.04, u * H * f + 0.16 * w * f + 0.12 * e), 0); put(bars, i, f > 0.02 ? c : off, f > 0.02 ? (mark ? 1.15 : 0.32 + 0.6 * u) : 1, 0.16 * w * f + 0.06 * e);
          }
          sent(bars);
          edge.emissiveIntensity = 0.75 + 0.8 * wave(s, 1); ghost.visible = full(s, 1) > 0.9; ghost.position.y = B + H * (n + 1) / n; gm.opacity = 0.2 + 0.16 * Math.sin(t * 2.4);
          tags.forEach(function (l) { l.scale.setScalar(Math.max(0.001, full(s, l.userData.u)) + 0.16 * wave(s, l.userData.u)); l.rotation.y = -g.rotation.y; });
        } };
      },
      dots: function (g, q, c) {
        var N = num(q.v), n = Math.max(10, Math.min(600, Math.round(N / 10))), R = 2.42, B = 0.24, i, dots = many(new T.SphereGeometry(0.083, 14, 10), n), pos = [], edge = K.lit(c, 0.9), arm = new T.Group(), line = K.lit(c, 1.6), tags = [];
        for (i = 0; i < n; i++) { var r = R * Math.sqrt((i + 0.5) / n), a = i * 2.39996; pos.push([Math.cos(a) * r, Math.sin(a) * r, Math.atan2(Math.sin(a), Math.cos(a))]); }
        g.add(K.mesh(new T.CylinderGeometry(2.72, 2.78, B, 96), deck, 0, B / 2, 0), K.mesh(new T.TorusGeometry(2.76, 0.022, 10, 120).rotateX(PI / 2), edge, 0, 0.13, 0, true), dots);
        /* the dots fill the field evenly from the middle, so the ring of 1,000 has exactly that many inside it */
        for (i = 1; i * 1000 < N; i++) {
          var rr1 = R * Math.sqrt(i * 1000 / N), l = K.tag(kilo(i * 1000), pale, INK, 0.36); g.add(K.mesh(new T.TorusGeometry(rr1, 0.014, 8, 100).rotateX(PI / 2), pale, 0, B + 0.012, 0, true));
          var la = [2.5, 1.45, 0.4][(i - 1) % 3]; l.position.set(Math.cos(la) * rr1, B + 0.42, Math.sin(la) * rr1); g.add(l); tags.push(l);
        }
        arm.add(K.mesh(rbox(2.6, 0.05, 0.05, 0.02, 1), line, 1.3, 0, 0, true), K.mesh(new T.CylinderGeometry(0.11, 0.13, 0.5, 24), K.steel, 0, -0.18, 0), K.mesh(new T.SphereGeometry(0.11, 20, 14), line, 2.6, 0, 0, true)); arm.position.y = B + 0.5; g.add(arm);
        return { tilt: 0.66, room: [[-2.8, 0, 0], [2.8, 0, 0], [0, 0, 2.8], [0, 0.2, -2.8]], y: 0, sway: 0, tick: function (s, t) {
          var way = sm(seg(s.a, 0, 1.25)) * PI * 2, ang = t * 0.8 + way, start = s.t0 * 0.8, two = PI * 2;
          for (i = 0; i < n; i++) {
            var d = pos[i], past = (((ang - d[2]) % two) + two) % two, first = (((d[2] - start) % two) + two) % two, on = !s.build || s.a > 1.25 || first < ang - start, lift = on ? Math.exp(-past * 2.4) : 0, e = near(s, d[0], d[1]);
            dum.position.set(d[0], B + 0.09 + 0.34 * lift + 0.45 * e, d[1]); dum.rotation.set(0, 0, 0); dum.scale.setScalar(1 + 0.3 * lift); put(dots, i, on ? c : off, on ? 0.62 + 0.38 * Math.exp(-past * 0.7) : 1, 0.22 * lift);
          }
          sent(dots); arm.rotation.y = -ang;
        } };
      }
    };
    var st = L.map(function (q, n) {
      var kind = SH.indexOf(q.shape) >= 0 ? q.shape : SH[n % 4], g = new T.Group(), d = MAKE[kind](g, q, COL[n % 4]);
      G.add(g);
      return { g: g, d: d, go: 0, build: false, a: 9, t0: -9, last: 0, p: { on: false, k: 0, x: 0, z: 0 } };
    });
    var plane = new T.Plane(new T.Vector3(0, 1, 0), -0.8), hp = new T.Vector3(), me;
    return (me = { add: G, still: 3, turn: 0, tilt: 0.4, edge: 0.86, tone: tone, hit: [],
      part: function (n) { at = Math.min(n, L.length - 1); tone.set(COL[at % 4]); me.tilt = st[at].d.tilt; st.forEach(function (s, i) { s.g.visible = i === at; }); },
      theme: function (light) { rule.color.set(light ? 0x1d2a26 : 0xf6f3ea); rule.emissive.set(light ? 0x000000 : 0xf6f3ea); },
      view: function () { return at + 1; }, /* every chart has a framing of its own */
      roll: function (n, build) { if (st[n]) { st[n].go = build ? 2 : 1; } },
      over: function (ray, n) {
        var s = st[n || 0], p = s.p, was = p.on;
        p.on = !!ray.ray.intersectPlane(plane, hp);
        if (p.on) { s.g.worldToLocal(hp); p.on = Math.abs(hp.x) < 3 && Math.abs(hp.z) < 3; p.x = hp.x; p.z = hp.z; }
        return p.on || was;
      },
      room: function () { return st[at].d.room.map(function (v) { return new T.Vector3(v[0], v[1], v[2]).applyAxisAngle(new T.Vector3(0, 1, 0), st[at].d.y); }); },
      tick: function (t) {
        var s = st[at], dt = Math.min(0.1, Math.max(0, t - s.last));
        s.last = t; if (s.go) { s.build = s.go === 2; s.go = 0; s.t0 = t; } s.a = t - s.t0;
        s.p.k += ((s.p.on ? 1 : 0) - s.p.k) * (1 - Math.exp(-dt * 8));
        s.g.rotation.y = s.d.y + Math.sin(t * 0.5) * s.d.sway;
        s.d.tick(s, t);
      } });
  };

  /* how I keep quality high: one labeled item, and the five steps lying over it as plates of glass. mode([0 to 1, ...]) opens the gap
     under each step, one number per step; pin(l, right) is the spot on layer l (0: the item itself) where its callout line starts */
  S.layers = function (K) {
    var D = K.words.sets, G = new T.Group(), P = [], open = [0, 0, 0, 0, 0], cols = [0x6fe3a9, 0xf2b65e, 0xff8f7a, 0xab9dff, 0xf6f3ea], w = 5.2, d = 3.5;
    G.rotation.y = -0.5;
    var road = tex(1040, 700, function (x, a, b) {
      var g = x.createLinearGradient(0, 0, 0, b * 0.5), i; g.addColorStop(0, "#26306a"); g.addColorStop(0.7, "#d9785a"); g.addColorStop(1, "#ffc07a"); x.fillStyle = g; x.fillRect(0, 0, a, b * 0.5);
      for (i = 0; i < 16; i++) { x.fillStyle = i % 2 ? "#2a2446" : "#352c55"; x.fillRect(i * 68 - 10, b * 0.5 - 60 - rnd(i) * 130, 62, 200); }
      x.fillStyle = "#30343c"; x.beginPath(); x.moveTo(a * 0.42, b * 0.47); x.lineTo(a * 0.58, b * 0.47); x.lineTo(a * 1.25, b); x.lineTo(-a * 0.25, b); x.fill();
      x.fillStyle = "#4b4a56"; x.fillRect(0, b * 0.5, 0, 0); x.fillStyle = "#efe9da"; for (i = 0; i < 5; i++) { x.fillRect(a / 2 - 3 - i * 3, b * 0.52 + i * i * 20, 6 + i * 6, 14 + i * 15); }
      x.fillStyle = "#f3efe5"; rr(x, 560, 330, 260, 190, 34); x.fill(); x.fillStyle = "#1d2630"; rr(x, 592, 346, 196, 70, 18); x.fill(); x.fillStyle = "#ff3d4f"; rr(x, 574, 440, 52, 28, 8); x.fill(); rr(x, 754, 440, 52, 28, 8); x.fill(); x.fillStyle = "#14181d"; x.fillRect(582, 512, 44, 36); x.fillRect(754, 512, 44, 36);
      x.fillStyle = "#23935d"; rr(x, 300, 320, 130, 120, 20); x.fill(); x.fillStyle = "#132019"; x.fillRect(316, 336, 98, 40);
    });
    var base = K.group(0, 0.17, 0, K.mesh(rbox(w, 0.3, d, 0.12, 4), K.black)), rd = K.decal(w - 0.16, d - 0.16, road, true); rd.rotation.x = -PI / 2; rd.position.y = 0.152; base.add(rd); G.add(base);
    var art = [
      function (x) { for (var i = 0; i < 5; i++) { x.lineWidth = 9; rr(x, 70, 70 + i * 116, 52, 52, 12); x.stroke(); x.beginPath(); x.moveTo(82, 96 + i * 116); x.lineTo(94, 110 + i * 116); x.lineTo(114, 82 + i * 116); x.stroke(); x.fillRect(160, 84 + i * 116, 460 + rnd(i) * 300, 22); } },
      function (x) { x.lineWidth = 14; [[540, 306, 300, 260], [280, 296, 170, 164]].forEach(function (q) { x.strokeRect(q[0], q[1], q[2], q[3]); x.fillRect(q[0] - 7, q[1] - 48, q[2] * 0.62, 48); }); },
      function (x) { x.lineWidth = 12; x.setLineDash([34, 22]); x.strokeRect(120, 130, 380, 440); x.setLineDash([]); x.beginPath(); x.moveTo(770, 200); x.lineTo(930, 480); x.lineTo(610, 480); x.closePath(); x.lineJoin = "round"; x.stroke(); x.fillRect(760, 292, 20, 96); x.fillRect(760, 412, 20, 22); },
      function (x) { x.lineWidth = 26; x.lineCap = x.lineJoin = "round"; [[230, 350, 1], [520, 350, 1], [810, 350, 1]].forEach(function (q) { x.beginPath(); x.arc(q[0], q[1], 104, 0, 7); x.stroke(); x.beginPath(); x.moveTo(q[0] - 46, q[1] + 4); x.lineTo(q[0] - 10, q[1] + 40); x.lineTo(q[0] + 50, q[1] - 36); x.stroke(); }); },
      function (x) { [180, 300, 250, 390, 350, 470].forEach(function (h, i) { rr(x, 130 + i * 136, 600 - h, 84, h, 14); x.fill(); }); }
    ];
    D.steps.slice(0, 5).forEach(function (s, i) {
      var c = new T.Color(cols[i]), g = new T.Group(), m = K.phys(cols[i], 0.12, 0, { transparent: true, opacity: 0.3, clearcoat: 1, clearcoatRoughness: 0.05, side: T.FrontSide, depthWrite: false }), css = "#" + c.getHexString();
      var pl = K.mesh(rbox(w, 0.13, d, 0.06, 3), m); pl.receiveShadow = false;
      var a = K.decal(w - 0.3, d - 0.3, tex(1040, 700, function (x) { x.strokeStyle = x.fillStyle = css; art[i](x); })); a.rotation.x = -PI / 2; a.position.y = 0.07;
      var l = K.tag(s, K.phys(cols[i], 0.32, 0, { clearcoat: 0.8, emissive: cols[i], emissiveIntensity: 0.12 }), INK, 0.42); l.position.set(-w / 2 + l.userData.w / 2 + 0.14, 0, d / 2 + 0.03);
      g.add(pl, a, l); G.add(g); P.push(g);
    });
    function lay() { /* the first step lies on top; a plate stands on every gap under it */
      var y = 0.36;
      for (var i = P.length - 1; i >= 0; i--) { y += lerp(0.27, 0.92, open[i] || 0); P[i].position.y = y; }
    }
    return { add: G, still: 2, turn: 0, tilt: 0.36, edge: 0.77, mode: function (v) { open = v; }, full: function () { var was = open; open = [1, 1, 1, 1, 1]; lay(); return function () { open = was; lay(); }; },
      pin: function (l, right, v) { return (l ? P[P.length - l] : base).localToWorld(v.set(right ? w / 2 : -w / 2, 0, right ? -d / 2 + 0.2 : d / 2 - 0.2)); }, tick: lay };
  };

  /* the tools and skills as a wall of cubes that stick together. pick(i) turns the cubes over to another group of skills. js/robot.js plays
     with it: hot(k) brings cube k forward with a rim of light, pull(k, x, y) drags at it while it still sticks (its neighbours give way a
     little), lift(k) takes it out and leaves its socket, put(k) presses it back in and the wall feels it */
  S.skills = function (K) {
    var D = K.words.sets, G = new T.Group(), N = 0, tiles = [], cur = D.groupAt || 0, flip = 1, last = 0, cache = {}, i, tg = rbox(1.32, 1.32, 0.86, 0.2, 5), socket = rbox(1.27, 1.27, 0.1, 0.05, 3), hotAt = -1, held = -1, sx = 0, sy = 0;
    D.groups.forEach(function (g) { N = Math.max(N, g.length); });
    function face(gi, k) {
      var s = (D.groups[gi] || [])[k], id = gi + ":" + k;
      if (!s) { return null; }
      return cache[id] || (cache[id] = tex(256, 256, function (x) {
        var im = pic(K, s.src);
        if (im) { fit(x, im, 44, 44, 168, 168); } else { x.fillStyle = "#14181d"; x.font = K.font(s.text.length > 2 ? 74 : 124, 700); x.textAlign = "center"; x.textBaseline = "middle"; x.fillText(s.text, 128, 136); }
      }));
    }
    function place(n, k) { /* where block k of n stands: [x, y, scale] */
      var c = n > 9 ? 5 : n > 4 ? 3 : 2, rows = Math.ceil(n / c), r = Math.floor(k / c), inRow = r === rows - 1 ? n - r * c : c, s = n > 9 ? 1.12 : n > 4 ? 1.32 : 1.9, gap = 1.325 * s;
      return [((k % c) - (inRow - 1) / 2) * gap, 0.86 * s + (rows - 1 - r) * gap, s];
    }
    for (i = 0; i < N; i++) {
      var g = new T.Group(), a = K.decal(0.96, 0.96, face(cur, 0) || face(0, 0), true), b = K.decal(0.96, 0.96, face(cur, 0) || face(0, 0), true);
      a.position.z = 0.434; b.position.z = -0.434; b.rotation.x = PI; g.add(K.mesh(tg, K.ivory), a, b);
      var rimM = new T.MeshBasicMaterial({ color: MINT, transparent: true, opacity: 0, toneMapped: false, depthWrite: false }), rim = new T.Mesh(rbox(1.42, 1.42, 0.5, 0.2, 4), rimM), hole = K.mesh(socket, K.phys(0x11181c, 0.4, 0.4, { clearcoat: 0.8, emissive: 0x2fc9bd, emissiveIntensity: 0.1 }));
      G.add(rim, hole); hole.visible = false;
      g.userData = { a: a, b: b, rim: rim, hole: hole, up: 0, out: false, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, home: new T.Vector3(), s: 1 }; G.add(g); tiles.push(g);
    }
    function show(gi, side) { tiles.forEach(function (q, k) { var t = face(gi, k), m = q.userData[side].material; if (t) { m.map = t; m.needsUpdate = true; } }); }
    show(cur, "a");
    var from = cur, turn = 0;
    /* a push that runs outwards from cube k */
    function shake(k, f) { var c = tiles[k].userData.home; tiles.forEach(function (q, j) { var u = q.userData, d = u.home.distanceTo(c); if (j !== k && d < 3.4) { u.vx += (u.home.x - c.x) / d * f / d; u.vy += (u.home.y - c.y) / d * f / d; u.vz -= Math.abs(f) * 0.9 / d; } }); }
    G.rotation.y = -0.34;
    return { add: G, still: 2, turn: 0, tilt: 0.1,
      room: function () { var o = []; D.groups.forEach(function (g) { g.forEach(function (s, k) { var p = place(g.length, k), e = 0.7 * p[2]; o.push(new T.Vector3(p[0] - e, p[1] - e, 0.3), new T.Vector3(p[0] + e, p[1] + e, 0.3)); }); }); return o; },
      hit: tiles.map(function (g, k) { return [g, k]; }), tiles: tiles,
      group: function () { return cur; }, count: function () { return D.groups[cur].length; }, busy: function () { return flip < 1; },
      face: function (k) { return face(cur, k); },
      hot: function (k) { hotAt = k; },
      pull: function (k, x, y) { held = k; sx = x; sy = y; },
      lift: function (k) { var q = tiles[k].userData; if (held === k) { held = -1; } q.out = true; q.x = q.y = q.z = 0; hotAt = -1; shake(k, -1.5); },
      put: function (k, now) { var q = tiles[k].userData; held = -1; q.out = false; q.x = q.y = 0; if (now) { return; } q.z = 0.9; q.vz = -9; shake(k, 2.4); },
      pick: function (n, now) { if (n === cur || !D.groups[n]) { return; } held = hotAt = -1; tiles.forEach(function (q) { q.userData.out = false; }); from = cur; cur = n; turn++; show(cur, turn % 2 ? "b" : "a"); flip = now ? 1 : 0; },
      tick: function (t) {
        var dt = Math.min(0.06, Math.max(0, t - last)), A = D.groups[from].length, B = D.groups[cur].length; last = t;
        if (flip < 1) { flip = Math.min(1, flip + dt / 1.15); }
        tiles.forEach(function (q, k) {
          var e = sm(seg(flip, k * 0.024, 0.6 + k * 0.024)), p = place(A, Math.min(k, A - 1)), r = place(B, Math.min(k, B - 1)), sa = k < A ? p[2] : 0, sb = k < B ? r[2] : 0, x = lerp(p[0], r[0], e), s = lerp(sa, sb, e);
          q.visible = s > 0.01; q.scale.setScalar(Math.max(0.001, s));
          var u = q.userData, near, gx = 0, gy = 0, n;
          u.home.set(x, lerp(p[1], r[1], e), 0); u.s = s;
          /* glue: the cube that is dragged at goes along, the ones beside it a little less */
          if (held >= 0) { near = held === k ? 1 : Math.max(0, 1 - tiles[held].userData.home.distanceTo(u.home) / (s * 2.3)) * 0.75; gx = sx * near; gy = sy * near; }
          for (n = 0; n < 2; n++) { u.vx += ((gx - u.x) * 260 - u.vx * 17) * dt / 2; u.vy += ((gy - u.y) * 260 - u.vy * 17) * dt / 2; u.vz += (-u.z * 260 - u.vz * 17) * dt / 2; u.x += u.vx * dt / 2; u.y += u.vy * dt / 2; u.z += u.vz * dt / 2; }
          u.up += ((k === hotAt || k === held ? 1 : 0) - u.up) * (1 - Math.exp(-dt * 14));
          if (u.out) { q.visible = false; }
          q.position.set(x + u.x, u.home.y + u.y, Math.sin(e * PI) * 1.1 + u.z + u.up * 0.42 * s);
          q.rotation.set((turn - 1 + e) * PI * (turn ? 1 : 0), 0, 0);
          u.rim.visible = u.up > 0.02 && !u.out && s > 0.01; u.rim.position.copy(q.position); u.rim.position.z -= 0.1; u.rim.scale.setScalar(Math.max(0.001, s)); u.rim.material.opacity = u.up;
          u.hole.visible = u.out; u.hole.position.set(x, u.home.y, -0.3 * s); u.hole.scale.setScalar(Math.max(0.001, s));
        });
        G.position.y = Math.sin(t * 0.7) * 0.04;
      } };
  };

  /* one cube on its own, on its way over the page (js/robot.js). show(map): its face; lean(x, y): how far it tips */
  S.block = function (K) {
    var G = new T.Group(), C = new T.Group(), d = K.decal(0.96, 0.96, K.poolT, true), lx = 0, ly = 0, x = 0, y = 0, last = 0;
    d.position.z = 0.434; C.add(K.mesh(rbox(1.32, 1.32, 0.86, 0.2, 5), K.ivory), d); C.position.y = 1; G.add(C);
    return { add: G, still: 0, turn: -0.34, tilt: 0.1, bare: true, edge: 0.99, tile: C,
      room: function () { return [new T.Vector3(-1, 0, 0), new T.Vector3(1, 2, 0)]; },
      show: function (map) { if (map) { d.material.map = map; d.material.needsUpdate = true; } }, lean: function (a, b) { lx = a; ly = b; },
      tick: function (t) { var k = 1 - Math.exp(-Math.min(0.1, Math.max(0, t - last)) * 12); last = t; x += (lx - x) * k; y += (ly - y) * k; C.rotation.set(y, x, -x * 0.35); } };
  };

  /* the little robot that keeps the page in order (js/robot.js): a round-cornered head with a dark face and two bright eyes, a small body,
     two arms. It hovers. pose: what js/robot.js wants of it: armL and armR (0 hanging, 1.57 straight out, 3.1 up), lean (forward to the
     side it flies to), yaw, lookX and lookY, joy (0 to 1: the eyes smile) */
  S.bot = function (K) {
    var G = new T.Group(), B = new T.Group(), H = new T.Group(), shell = K.phys(0xf6f3ea, 0.26, 0, { clearcoat: 1, clearcoatRoughness: 0.12 }), dark = K.phys(0x0c1114, 0.16, 0.3, { clearcoat: 1, clearcoatRoughness: 0.04 }), eyeM = K.lit(0x8dffc9, 1.5), tipM = K.lit(MINT, 1.3);
    var pose = { armL: 0.35, armR: 0.35, lean: 0, yaw: 0, lookX: 0, lookY: 0, joy: 0 }, now = {}, last = 0, k; for (k in pose) { now[k] = pose[k]; }
    H.position.y = 2.42; B.add(H); G.add(B);
    H.add(K.mesh(rbox(2.0, 1.56, 1.5, 0.62, 7), shell), K.mesh(rbox(1.6, 1.08, 0.3, 0.42, 6), dark, 0, -0.02, 0.66));
    [-1, 1].forEach(function (s) { H.add(K.mesh(new T.CylinderGeometry(0.3, 0.3, 0.2, 40).rotateZ(PI / 2), K.mint, s * 1.03, 0, 0), K.mesh(new T.CylinderGeometry(0.18, 0.18, 0.26, 32).rotateZ(PI / 2), shell, s * 1.05, 0, 0)); });
    H.add(K.mesh(new T.CylinderGeometry(0.035, 0.05, 0.42, 16), K.steel, 0, 0.94, 0), K.mesh(new T.SphereGeometry(0.13, 28, 20), tipM, 0, 1.2, 0));
    var eyes = [-1, 1].map(function (s) { var g = K.group(s * 0.36, 0.02, 0.82), open = K.mesh(new T.CapsuleGeometry(0.125, 0.17, 8, 24), eyeM, 0, 0, 0, true), glad = K.mesh(new T.TorusGeometry(0.17, 0.05, 12, 28, PI), eyeM, 0, -0.06, 0, true); open.scale.z = 0.35; g.add(open, glad); H.add(g); return [g, open, glad]; });
    var smile = K.mesh(new T.TorusGeometry(0.13, 0.026, 10, 24, PI), eyeM, 0, -0.25, 0.815, true); smile.rotation.z = PI; H.add(smile);
    [-1, 1].forEach(function (s) { var c = K.mesh(new T.CircleGeometry(0.1, 24), new T.MeshBasicMaterial({ color: 0xff8f9c, transparent: true, opacity: 0.5 }), s * 0.6, -0.24, 0.815, true); H.add(c); });
    B.add(K.mesh(new T.CylinderGeometry(0.24, 0.28, 0.2, 32), dark, 0, 1.58, 0), K.mesh(rbox(1.22, 1.02, 1.0, 0.42, 6), shell, 0, 1.06, 0), K.mesh(rbox(0.5, 0.34, 0.1, 0.1, 4), dark, 0, 1.12, 0.48), K.mesh(rbox(0.3, 0.06, 0.05, 0.02, 2), tipM, 0, 1.12, 0.535, true));
    B.add(K.mesh(new T.CylinderGeometry(0.34, 0.2, 0.16, 36), K.graphite, 0, 0.52, 0), K.mesh(new T.CylinderGeometry(0.17, 0.1, 0.08, 28), tipM, 0, 0.42, 0, true));
    var jet = K.glow(MINT, 1.1, 0.7); jet.position.set(0, 0.26, 0); B.add(jet);
    var arms = [-1, 1].map(function (s) { var a = K.group(s * 0.66, 1.36, 0.06, K.mesh(new T.SphereGeometry(0.17, 28, 20), K.mint), K.mesh(new T.CapsuleGeometry(0.115, 0.42, 8, 20), shell, 0, -0.34, 0), K.mesh(new T.SphereGeometry(0.19, 28, 20), dark, 0, -0.7, 0)); B.add(a); return a; });
    return { add: G, still: 0, turn: 0, tilt: 0.08, bare: true, edge: 0.98, pose: pose,
      room: function () { return [new T.Vector3(-1.75, 0.1, 0), new T.Vector3(1.75, 3.78, 0), new T.Vector3(0, 3.78, 0.9)]; },
      tick: function (t) {
        var dt = Math.min(0.1, Math.max(0, t - last)), e = 1 - Math.exp(-dt * 13), arm = 1 - Math.exp(-dt * 26), n, bl = (t % 3.4) < 0.14 ? 0.12 : 1; last = t;
        for (n in pose) { now[n] += (pose[n] - now[n]) * (n.indexOf("arm") ? e : arm); }
        B.position.y = Math.sin(t * 2.6) * 0.05; B.rotation.set(0, now.yaw, -now.lean * 0.34);
        H.rotation.set(-now.lookY * 0.3, now.lookX * 0.45, Math.sin(t * 1.3) * 0.03 + now.lean * 0.12);
        arms[0].rotation.z = -now.armL; arms[1].rotation.z = now.armR;
        eyes.forEach(function (q) { q[1].visible = now.joy < 0.5; q[2].visible = now.joy >= 0.5; q[1].scale.y = bl; q[0].position.x = (q === eyes[0] ? -0.36 : 0.36) + now.lookX * 0.09; q[0].position.y = 0.02 + now.lookY * 0.08; });
        jet.material.opacity = 0.6 + 0.2 * Math.sin(t * 17); tipM.emissiveIntensity = 1.1 + 0.5 * Math.sin(t * 5);
      } };
  };

  /* the years as a staircase: one bar per year, the logos of that year's employers standing on it. The "Current" sign stands on the current employer's logo only.
     hot(i) lifts the bar under the pointer; marks are the corners of each bar, for the links js/main.js lays over them */
  S.career = function (K) {
    var G = new T.Group(), R = K.words.sets.years, n = R.length, w = Math.min(2.5, 9 / n), sw = Math.min(1.12, w * 0.46), sh = sw * 0.76, step = 2.6 / Math.max(2, n), flags = [], bars = [], marks = [], at = -1, last = 0;
    G.rotation.y = -0.3;
    R.forEach(function (r, i) {
      var h = 0.8 + i * step, x = (i - (n - 1) / 2) * w, B = K.group(x, 0, 0), m = (r.now ? K.mint : K.graphite).clone(), top = h, up = 0, q = r.orgs, rows = Math.ceil(q.length / 2);
      var yr = K.decal(w * 0.72, w * 0.27, tex(320, 120, function (c) { c.font = K.font(82, 700, "wide"); c.fillStyle = r.now ? INK : "#f4f2ea"; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText(r.year, 160, 64); }));
      B.add(K.mesh(rbox(w - 0.07, h, 2.5, 0.08, 3), m, 0, h / 2, 0)); yr.position.set(0, h - w * 0.17, 1.252); B.add(yr);
      q.forEach(function (o, k) { /* two to a row, the newest on top; a pair reads like time: the earlier one on the left, the newest on the right */
        var row = rows - 1 - Math.floor(k / 2), inRow = row === rows - 1 && q.length > 1 && q.length % 2 ? 1 : q.length === 1 ? 1 : 2, col = q.length % 2 ? (k === 0 ? 0 : (k - 1) % 2) : 1 - k % 2;
        if (q.length % 2) { row = k === 0 ? rows - 1 : rows - 2 - Math.floor((k - 1) / 2); inRow = k === 0 ? 1 : 2; }
        var im = pic(K, o.src), g = K.group((col - (inRow - 1) / 2) * (sw + 0.06), h + sh / 2 + row * (sh + 0.03), 0.35), lg = K.decal(sw * 0.88, sh * 0.84, tex(420, 300, function (c) { if (im) { fit(c, im, 20, 20, 380, 260); } else { c.fillStyle = "#14181d"; c.font = K.font(110, 700); c.textAlign = "center"; c.textBaseline = "middle"; c.fillText(o.text, 210, 156); } }), true);
        g.add(K.mesh(rbox(sw, sh, 0.22, 0.08, 4), K.ivory)); lg.position.z = 0.113; g.add(lg); B.add(g);
        top = Math.max(top, h + (row + 1) * (sh + 0.03));
        if (r.now && o.now) { var f = K.tag(r.now, K.mint, INK, 0.4); f.position.set(0, sh / 2 + 0.3, 0); g.add(f); flags.push(f); up = Math.max(up, h + (row + 1) * (sh + 0.03) + 0.56); }
      });
      top = Math.max(top, up);
      G.add(B); bars.push({ g: B, m: m, y: 0, base: m.emissive.getHex(), k: m.emissiveIntensity });
      marks.push([[x - w / 2, 0, 1.25], [x + w / 2, 0, 1.25], [x - w / 2, h, 1.25], [x + w / 2, h, 1.25], [x - w / 2 + 0.1, top, 0.4], [x + w / 2 - 0.1, top, 0.4]].map(function (p) { return new T.Vector3(p[0], p[1], p[2]); }));
    });
    return { add: G, still: 2, turn: 0, tilt: 0.2, edge: 0.88, marks: marks, hot: function (i, now) { at = i; if (now) { bars.forEach(function (b, k) { b.y = k === i ? 1 : 0; }); } }, tick: function (t) {
      var k = 1 - Math.exp(-Math.min(0.1, Math.max(0, t - last)) * 11); last = t;
      bars.forEach(function (b, i) { b.y += ((i === at ? 1 : 0) - b.y) * k; b.g.position.y = b.y * 0.2; b.m.emissive.setHex(b.y > 0.01 && !b.base ? MINT : b.base); b.m.emissiveIntensity = b.base ? b.k + b.y * 0.2 : b.y * 0.22; });
      flags.forEach(function (f) { f.rotation.y = Math.sin(t * 1.1) * 0.22; });
    } };
  };

  /* the degrees as books under a graduation cap, with the crests as medals */
  S.degrees = function (K) {
    var G = new T.Group(), B = K.words.sets.books, y = 0, cols = [0x7a1f2e, 0x1f5a4a, 0x26407c, 0x8a5a1c], cap = new T.Group(), cloth = K.phys(0x15171c, 0.78, 0, { sheen: 0.6 }), gold = K.phys(0xffc23a, 0.35, 0.15, { clearcoat: 0.5 }), i;
    G.rotation.y = -0.34;
    B.slice().reverse().forEach(function (b, n) {
      var h = 0.72, w = 5 - n * 0.3, d = 3.3 - n * 0.14, g = K.group((n % 2 ? 0.14 : -0.08), y + h / 2, 0), m = K.phys(cols[n % 4], 0.5, 0, { clearcoat: 0.25 });
      g.rotation.y = [0.05, -0.07, 0.04][n % 3];
      g.add(K.mesh(rbox(w, 0.08, d, 0.035, 2), m, 0, h / 2 - 0.04, 0), K.mesh(rbox(w, 0.08, d, 0.035, 2), m, 0, -h / 2 + 0.04, 0), K.mesh(rbox(w - 0.02, h, 0.14, 0.06, 3), m, 0, 0, d / 2 - 0.05), K.mesh(rbox(w - 0.22, h - 0.14, d - 0.2, 0.02, 1), K.ivory, 0, 0, -0.08));
      var t = K.decal(w - 0.5, h - 0.16, tex(1200, 150, function (x, a) { var s = 78; x.font = K.font(s, 650); while (x.measureText(b).width > a - 60 && s > 30) { s -= 3; x.font = K.font(s, 650); } x.fillStyle = "#ffdf9a"; x.textAlign = "center"; x.textBaseline = "middle"; x.fillText(b, a / 2, 80); }));
      t.position.set(0, 0, d / 2 + 0.024); g.add(t); G.add(g); y += h;
    });
    cap.add(K.mesh(lathe([[0, 0], [1.08, 0], [1.14, 0.06], [1.02, 0.72], [0.9, 0.86], [0, 0.88]], 56), cloth, 0, 0, 0));
    var bd = K.mesh(rbox(3.3, 0.1, 3.3, 0.045, 3), cloth, 0, 0.92, 0); bd.rotation.y = PI / 4 + 0.12; cap.add(bd, K.mesh(new T.SphereGeometry(0.12, 24, 12), gold, 0, 1, 0));
    var cord = new T.CatmullRomCurve3([[0, 1.02, 0], [0.6, 1.02, 0.5], [1.32, 1.0, 1.06], [1.44, 0.8, 1.16], [1.45, 0.2, 1.17]].map(function (q) { return new T.Vector3(q[0], q[1], q[2]); })), ts = K.group(1.45, 0.2, 1.17);
    cap.add(K.mesh(new T.TubeGeometry(cord, 40, 0.032, 8), gold)); ts.add(K.mesh(new T.SphereGeometry(0.1, 20, 12), gold));
    for (i = 0; i < 16; i++) { var an = i / 16 * PI * 2, th = K.mesh(new T.CylinderGeometry(0.018, 0.022, 0.62, 6), gold, Math.cos(an) * 0.06, -0.36, Math.sin(an) * 0.06); th.rotation.set(Math.sin(an) * 0.1, 0, -Math.cos(an) * 0.1); ts.add(th); }
    cap.add(ts); cap.position.set(-0.1, y, 0); cap.rotation.set(0.03, 0.2, -0.04); G.add(cap);
    /* the crests */
    K.words.sets.crests.slice(0, 2).forEach(function (c, n) {
      var g = K.group(n ? 3.55 : -3.45, 0.98, n ? 1.0 : 1.5), im = pic(K, c.src), f = K.decal(1.5, 1.5, tex(420, 420, function (x) { x.beginPath(); x.arc(210, 210, 208, 0, 7); x.fillStyle = "#f7f4ea"; x.fill(); if (im) { fit(x, im, 66, 66, 288, 288); } else { x.fillStyle = "#14181d"; x.font = K.font(104, 700); x.textAlign = "center"; x.textBaseline = "middle"; x.fillText(c.text, 210, 218); } }), true);
      g.add(K.mesh(new T.CylinderGeometry(0.96, 0.96, 0.2, 64).rotateX(PI / 2), K.brass), K.mesh(new T.TorusGeometry(0.88, 0.07, 14, 64), K.brass, 0, 0, 0.1)); f.position.z = 0.112; g.add(f);
      g.rotation.set(-0.16, n ? -0.2 : 0.42, 0); G.add(g);
    });
    /* a rolled diploma */
    var ro = K.group(0.9, 0.27, 2.75, K.mesh(new T.CylinderGeometry(0.26, 0.26, 2.7, 40).rotateZ(PI / 2), K.ivory), K.mesh(new T.CylinderGeometry(0.278, 0.278, 0.34, 40).rotateZ(PI / 2), K.phys(0xc42038, 0.45, 0))); ro.rotation.y = 0.22; G.add(ro);
    return { add: G, still: 2, turn: 0, tilt: 0.24, tick: function (t) { ts.rotation.z = Math.sin(t * 1.3) * 0.09; cap.rotation.y = 0.2 + Math.sin(t * 0.4) * 0.05; } };
  };

  /* one certificate on a stand. pick(n) turns the card over: the certificate chosen is on the side that comes round */
  S.certs = function (K) {
    var G = new T.Group(), C = new T.Group(), L = K.words.sets.certs, w = 3.5, h = 2.49, at = 0, side = 0, ang = 0, want = 0, last = -1, pics = {}, faces;
    function face(n) {
      var c = L[n];
      return pics[n] || (pics[n] = tex(1500, 1068, function (x) {
        var q = 50, W = 750, H = 534; x.scale(2, 2); x.fillStyle = "#f8f5ec"; rr(x, 0, 0, W, H, 26); x.fill(); x.strokeStyle = "#d8b45a"; x.lineWidth = 5; rr(x, 22, 22, W - 44, H - 44, 14); x.stroke();
        c.src.forEach(function (s) { var im = pic(K, s); if (im) { fit(x, im, q, 48, 84, 84); q += 104; } });
        /* the whole title: a long one is set smaller */
        x.fillStyle = "#14181d"; var z = 60, ls; do { z -= 4; x.font = K.font(z, 700); ls = lines(x, c.title, W - 104, 9); } while (z > 32 && ls.length * z * 1.125 > 262);
        ls.forEach(function (l, j) { x.fillText(l, 50, 152 + z + j * z * 1.125); });
        x.fillStyle = "#5b6068"; x.font = K.font(33, 500); x.fillText(c.by, 50, H - 52);
      }));
    }
    faces = [0, 1].map(function (s) { var d = K.decal(w - 0.07, h - 0.07, face(0), true); d.position.z = s ? -0.064 : 0.064; d.rotation.y = s ? PI : 0; d.material.emissive.set(0xffffff); d.material.emissiveMap = d.material.map; d.material.emissiveIntensity = 0.16; C.add(d); return d; });
    C.add(K.mesh(rbox(w, h, 0.12, 0.055, 4), K.ivory)); C.position.y = 0.36 + h / 2; C.rotation.x = -0.03;
    G.add(K.mesh(lathe([[0, 0], [2.12, 0], [2.24, 0.07], [2.24, 0.2], [2.12, 0.28], [0, 0.28]], 96), K.graphite), K.mesh(new T.TorusGeometry(2.18, 0.026, 10, 120).rotateX(PI / 2), K.mint, 0, 0.262, 0), K.mesh(rbox(w * 0.62, 0.16, 0.34, 0.06, 3), K.alu, 0, 0.34, 0), C);
    return { add: G, still: 1.2, turn: -0.2, tilt: 0.16, edge: 0.94,
      pick: function (n, now) {
        n = Math.max(0, Math.min(L.length - 1, n));
        if (n !== at) { side = 1 - side; want += PI; at = n; }
        faces[side].material.map = faces[side].material.emissiveMap = face(n);
        if (now) { ang = want; }
      },
      /* the card needs room to turn */
      room: function () { var o = [], n; for (n = 0; n < 16; n++) { o.push(new T.Vector3(Math.cos(n * PI / 8) * 2.24, 0, Math.sin(n * PI / 8) * 2.24)); } [-1, 1].forEach(function (s) { o.push(new T.Vector3(s * w / 2, 0.4 + h, 0), new T.Vector3(0, 0.4 + h, s * 0.5)); }); return o; },
      tick: function (t) { var dt = last < 0 || t < last ? 0 : Math.min(0.1, t - last); last = t; ang += (want - ang) * (1 - Math.exp(-dt * 6)); if (want - ang < 0.001) { ang = want; } C.rotation.y = ang + Math.sin(t * 0.5) * 0.07; } };
  };

  /* the box lab: the car on a stand, the exact box dashed in amber and the visitor's box in mint. set(m, a): m is the space left on every
     side as a share of the car's size (below 0 the box cuts into the car), a runs from 0 to 1 while the box assembles itself.
     Space inside the box that is not the car's is tinted amber; whatever sticks out of the box turns red */
  S.boxlab = function (K) {
    var G = new T.Group(), C = new T.Group(), cr = carH(K), car = cr.g, B = new T.Box3(), t3 = new T.Box3(), m = 0.1, a = 1, i, k, dum = new T.Object3D();
    G.rotation.y = -0.66;
    car.children.slice().forEach(function (e) { if (e.isSprite) { car.remove(e); } });
    cr.brake.emissiveIntensity = 0.5;
    car.updateMatrixWorld(true);
    car.traverse(function (e) { if (e.isMesh) { e.geometry.computeBoundingBox(); B.union(t3.copy(e.geometry.boundingBox).applyMatrix4(e.matrixWorld)); } });
    var S3 = B.getSize(new T.Vector3()), mid = B.getCenter(new T.Vector3()), w = S3.x, h = S3.y, d = S3.z, Y = 1.75;
    car.position.copy(mid).negate(); C.position.y = Y; C.add(car); G.add(C);
    /* the stand */
    G.add(K.mesh(lathe([[0, 0], [1.02, 0], [1.1, 0.05], [1.1, 0.1], [1.0, 0.15], [0, 0.15]], 72), K.graphite), K.mesh(new T.TorusGeometry(1.05, 0.018, 8, 72).rotateX(PI / 2), K.mint, 0, 0.13, 0),
      K.mesh(new T.CylinderGeometry(0.07, 0.07, Y - h / 2 + 0.2, 24), K.alu, 0, (Y - h / 2 + 0.2) / 2 + 0.05, 0), K.mesh(rbox(0.9, 0.06, 1.5, 0.03, 2), K.steel, 0, Y - h / 2 + 0.24, 0));
    /* the exact box: dashes along its twelve edges */
    var L = [], step = 0.27, ax = [w, h, d];
    ax.forEach(function (len, x) {
      var n = Math.max(3, Math.round(len / step)), o1 = ax[(x + 1) % 3] / 2, o2 = ax[(x + 2) % 3] / 2;
      [-1, 1].forEach(function (p) { [-1, 1].forEach(function (q) { for (i = 0; i < n; i++) { var v = [0, 0, 0], z = [0.02, 0.02, 0.02]; v[x] = ((i + 0.5) / n - 0.5) * len; v[(x + 1) % 3] = p * o1; v[(x + 2) % 3] = q * o2; z[x] = len / n * 0.56; L.push([v, z]); } }); });
    });
    var refM = K.lit(AMBER, 0.7), ref = new T.InstancedMesh(new T.BoxGeometry(1, 1, 1), refM, L.length);
    L.forEach(function (q, n) { dum.position.fromArray(q[0]); dum.scale.fromArray(q[1]); dum.updateMatrix(); ref.setMatrixAt(n, dum.matrix); });
    ref.frustumCulled = false; ref.userData.plain = true; C.add(ref);
    /* the visitor's box: thin edges that stretch, corner pieces that only move, so the lines keep their weight */
    var boxM = K.lit(MINT, 0.9), rod = new T.BoxGeometry(1, 1, 1), rods = [], caps = [];
    [0, 1, 2].forEach(function (x) { [-1, 1].forEach(function (p) { [-1, 1].forEach(function (q) {
      var e = new T.Mesh(rod, boxM); e.userData.plain = true; C.add(e); rods.push([e, x, p, q]);
      [-1, 1].forEach(function (r) { var c = new T.Mesh(rod, boxM); c.userData.plain = true; C.add(c); caps.push([c, x, p, q, r]); });
    }); }); });
    var airM = new T.MeshBasicMaterial({ color: AMBER, transparent: true, opacity: 0, side: T.BackSide, depthWrite: false, toneMapped: false }), air = new T.Mesh(rod, airM);
    var airF = new T.Mesh(rod, airM.clone()); airF.material.side = T.FrontSide; air.userData.raw = airF.userData.raw = true; air.renderOrder = 2; airF.renderOrder = 4; C.add(air, airF);
    /* what the box cuts off: the same car once more in red, shown only outside the six sides of the box */
    var planes = []; for (i = 0; i < 6; i++) { planes.push(new T.Plane()); }
    var cutM = new T.MeshBasicMaterial({ color: RED, transparent: true, opacity: 0.66, clippingPlanes: planes, clipIntersection: true, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), cut = new T.Group();
    var parts = []; car.traverse(function (e) { if (e.isMesh) { parts.push(e); } });
    C.updateMatrixWorld(true);
    var inv = new T.Matrix4().copy(C.matrixWorld).invert();
    parts.forEach(function (e) { var c = new T.Mesh(e.geometry, cutM); c.matrixAutoUpdate = false; c.matrix.multiplyMatrices(inv, e.matrixWorld); c.userData.raw = true; c.renderOrder = 3; cut.add(c); });
    C.add(cut);
    var hw = [0, 0, 0], nv = new T.Vector3();
    function lay() {
      var e = settle(a), g = 1 + 2 * m, z = [], th = 0.026, tc = 0.058, x;
      for (x = 0; x < 3; x++) { hw[x] = ax[x] * g / 2 * (1 + (1 - e) * 0.5); }
      rods.forEach(function (q) { x = q[1]; z = [th, th, th]; z[x] = Math.max(0.001, hw[x] * 2 * c01(a * 1.6 - 0.2)); q[0].scale.fromArray(z); z = [0, 0, 0]; z[(x + 1) % 3] = q[2] * hw[(x + 1) % 3]; z[(x + 2) % 3] = q[3] * hw[(x + 2) % 3]; q[0].position.fromArray(z); });
      caps.forEach(function (q) { x = q[1]; var len = Math.min(hw[x] * 0.5, 0.36) * c01(a * 3); z = [tc, tc, tc]; z[x] = len + tc; q[0].scale.fromArray(z); z = [0, 0, 0]; z[x] = q[4] * (hw[x] - len / 2); z[(x + 1) % 3] = q[2] * hw[(x + 1) % 3]; z[(x + 2) % 3] = q[3] * hw[(x + 2) % 3]; q[0].position.fromArray(z); });
      air.scale.set(hw[0] * 2, hw[1] * 2, hw[2] * 2); airF.scale.copy(air.scale);
      air.visible = airF.visible = m > 0.004 && a > 0.9; airM.opacity = Math.min(0.2, 0.04 + m * 0.6) * c01(a * 10 - 9); airF.material.opacity = airM.opacity * 0.32;
      cut.visible = m < -0.002;
      if (cut.visible) { C.updateMatrixWorld(true); for (x = 0; x < 6; x++) { nv.set(0, 0, 0).setComponent(x >> 1, x & 1 ? 1 : -1); planes[x].set(nv, -hw[x >> 1]).applyMatrix4(C.matrixWorld); } }
    }
    lay();
    return { add: G, still: 0, turn: 0, tilt: 0.3, edge: 0.88, tick: lay,
      set: function (v, b) { m = v; if (b !== undefined) { a = b; } },
      /* the camera steps back as the box grows, so all of it stays in view; the room it needs is a cylinder, so turning it is safe too */
      mix: function () { return sm((m - 0.06) / 0.34); },
      room: function (s) { var o = [], g = 1 + 2 * (s ? 0.4 : 0.1), r = Math.hypot(w, d) / 2 * g * 0.95; for (k = 0; k < 16; k++) { o.push(new T.Vector3(Math.cos(k * PI / 8) * r, Y - h * g / 2, Math.sin(k * PI / 8) * r), new T.Vector3(Math.cos(k * PI / 8) * r, Y + h * g / 2, Math.sin(k * PI / 8) * r)); } o.push(new T.Vector3(0, 0, 1.1), new T.Vector3(0, 0, -1.1)); return o; },
      /* 1 the visitor's box, 2 the exact box, 3 the space or the cut, 4 the mirror on the near side */
      pins: [function (v) { return C.localToWorld(v.set(-hw[0], hw[1], hw[2])); }, function (v) { return C.localToWorld(v.set(w / 2, h / 2, -d / 2)); },
        function (v) { return C.localToWorld(m < 0 ? v.set(0, 0.1 * h, d / 2) : v.set(w * 0.2, -(hw[1] + h / 2) / 2, hw[2])); }, function (v) { return C.localToWorld(v.set(1.06, 1.02 - mid.y, -0.46 - mid.z)); }] };
  };

  /* =========================================================================================================================
     the drawing style: a scene as an ink drawing, after the Inkworks skill. Flat three-step shading, one ink line per edge and an outline
     of the same width at any distance; no shadows, glow or reflections. In the light theme dark ink on pale parts, in the dark theme pale
     lines on dark parts. It is built the first time a scene is switched over; the studio look is put back exactly as it was.
     ========================================================================================================================= */
  var INKS = { light: { line: 0x161b26, a: 0.85, lo: 0.67, hi: 0.985, tint: [0.97, 0.99, 1.03] }, dark: { line: 0xdcebe3, a: 0.8, lo: 0.075, hi: 0.27, tint: [0.9, 1.02, 1.04] } };
  function inkKit() {
    var ramp = new T.DataTexture(new Uint8Array([150, 150, 150, 255, 205, 205, 205, 255, 255, 255, 255, 255]), 3, 1);
    ramp.minFilter = ramp.magFilter = T.NearestFilter; ramp.needsUpdate = true;
    var I = { ramp: ramp, line: new T.LineBasicMaterial({ transparent: true, fog: false, toneMapped: false }), edges: {}, flips: [],
      hull: new T.ShaderMaterial({ side: T.BackSide, uniforms: { c: { value: new T.Color() }, px: { value: 0.002 } },
        vertexShader: "uniform float px;\nvoid main(){vec4 p=vec4(position,1.);vec3 n=normal;\n#ifdef USE_INSTANCING\np=instanceMatrix*p;n=mat3(instanceMatrix)*n;\n#endif\nvec4 v=modelViewMatrix*p;v.xyz+=normalize(normalMatrix*n)*px*max(-v.z,.1);gl_Position=projectionMatrix*v;}",
        fragmentShader: "uniform vec3 c;\nvoid main(){gl_FragColor=vec4(c,1.);\n#include <colorspace_fragment>\n}" }) };
    /* the ink lines of a shape: a rounded box gets one line in the middle of each rounded edge, everything else its sharp edges */
    I.lines = function (g) {
      var b = g.userData.box, p, x, y, z, k, e;
      if (I.edges[g.uuid] !== undefined) { return I.edges[g.uuid]; }
      if (b) {
        if (Math.min(b[0], b[1], b[2]) < 0.075) { return (I.edges[g.uuid] = null); }
        k = b[3] * 0.293; x = b[0] / 2; y = b[1] / 2; z = b[2] / 2; p = [];
        [-1, 1].forEach(function (i) { [-1, 1].forEach(function (j) {
          p.push(-x + b[3], i * (y - k), j * (z - k), x - b[3], i * (y - k), j * (z - k), i * (x - k), -y + b[3], j * (z - k), i * (x - k), y - b[3], j * (z - k), i * (x - k), j * (y - k), -z + b[3], i * (x - k), j * (y - k), z - b[3]);
        }); });
        e = new T.BufferGeometry(); e.setAttribute("position", new T.Float32BufferAttribute(p, 3));
      } else { e = new T.EdgesGeometry(g, 34); if (!e.attributes.position.count) { e.dispose(); e = null; } }
      return (I.edges[g.uuid] = e);
    };
    /* a picture with its light and dark turned over, colours kept: for words that would vanish on the drawing's ground */
    I.flip = function (map) {
      if (map.userData.turned) { return map.userData.turned; }
      var c = doc.createElement("canvas"), x = c.getContext("2d"), d, q, i, s, t;
      c.width = map.image.width; c.height = map.image.height; x.drawImage(map.image, 0, 0);
      q = x.getImageData(0, 0, c.width, c.height); d = q.data;
      for (i = 0; i < d.length; i += 4) { s = 255 - Math.max(d[i], d[i + 1], d[i + 2]) - Math.min(d[i], d[i + 1], d[i + 2]); d[i] += s; d[i + 1] += s; d[i + 2] += s; }
      x.putImageData(q, 0, 0);
      t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; t.wrapS = map.wrapS; t.wrapT = map.wrapT; t.repeat.copy(map.repeat);
      made.push(t);
      return (map.userData.turned = t);
    };
    return I;
  }
  /* builds the drawing of one scene: every part gets its ink material, its lines and its outline, all switched off until drawn */
  function inkBuild(I, q) {
    var D = { parts: [], hide: [], extra: [], mats: [], by: {}, sun: new T.DirectionalLight(0xffffff, 2.2), sky: new T.HemisphereLight(0xffffff, 0x8a96aa, 1.5), th: "", on: false }, all = [];
    D.sun.position.set(-4, 8, 6); D.sun.visible = D.sky.visible = false; q.s.add(D.sun, D.sun.target, D.sky);
    q.d.add.traverse(function (e) { all.push(e); });
    all.forEach(function (e) {
      if (e.isSprite) { D.hide.push(e); return; }
      if (!e.isMesh || e.userData.raw) { return; }
      var m = e.material, r = D.by[m.uuid], solid, l, h;
      if (!r) {
        r = { src: m, map: m.map || null, live: !!(m.emissive && m.emissive.getHex()) };
        if (m.map && !m.alphaTest) { r.ink = new T.MeshBasicMaterial({ map: m.map, transparent: m.transparent, side: m.side, toneMapped: false, fog: false, polygonOffset: true, polygonOffsetFactor: m.transparent ? -2 : 1, polygonOffsetUnits: m.transparent ? 0 : 1 }); }
        else { r.ink = new T.MeshToonMaterial({ gradientMap: I.ramp, side: m.side, transparent: m.transparent, opacity: m.transparent ? Math.min(1, m.opacity * 1.4) : 1, depthWrite: m.depthWrite, toneMapped: false, fog: false, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 }); if (m.alphaTest) { r.ink.map = m.map; r.ink.alphaTest = m.alphaTest; r.map = null; } }
        D.by[m.uuid] = r; D.mats.push(r);
      }
      D.parts.push([e, m, r.ink, e.castShadow]);
      if (m.map && e.geometry.type === "BufferGeometry" && (l = I.lines(e.geometry))) { l = new T.LineSegments(l, I.line); l.visible = false; e.add(l); D.extra.push(l); } /* a sheet of paper: its edge */
      solid = !m.map && !m.transparent && e.geometry.type !== "PlaneGeometry" && !e.userData.plain;
      if (!solid) { return; }
      if (!e.isInstancedMesh && (l = I.lines(e.geometry))) { l = new T.LineSegments(l, I.line); l.visible = false; e.add(l); D.extra.push(l); }
      if (e.geometry.userData.box && Math.min.apply(null, e.geometry.userData.box.slice(0, 3)) < 0.05) { return; } /* hair-thin parts are lines already */
      if (e.isInstancedMesh) { h = new T.InstancedMesh(e.geometry, I.hull, e.count); h.instanceMatrix = e.instanceMatrix; h.frustumCulled = false; } else { h = new T.Mesh(e.geometry, I.hull); }
      h.visible = false; e.add(h); D.extra.push(h);
    });
    return D;
  }
  /* the ink colours of a part: greys are spread between the palest and the darkest allowed on this ground, colours stay themselves */
  function inkTone(c, th, out) {
    var o = INKS[th], h = {}, v;
    c.getHSL(h, T.SRGBColorSpace);
    if (h.s * (1 - Math.abs(2 * h.l - 1)) > 0.24) { /* a real colour, not a cream or a cool grey */ return out.setHSL(h.h, Math.min(h.s, 0.8), th === "light" ? Math.max(0.56, h.l) : Math.min(0.62, h.l), T.SRGBColorSpace); }
    v = lerp(o.lo, o.hi, Math.pow(h.l, 0.8));
    return out.setRGB(Math.min(1, v * o.tint[0]), Math.min(1, v * o.tint[1]), Math.min(1, v * o.tint[2]), T.SRGBColorSpace);
  }

  /* =========================================================================================================================
     the renderer and the places that show the scenes
     ========================================================================================================================= */
  function create(o) {
    T = window.SanjidLanyard && window.SanjidLanyard.THREE;
    if (!T) { throw new Error("three.js missing"); }
    var gl = doc.createElement("canvas"), renderer = new T.WebGLRenderer({ canvas: gl, antialias: true, alpha: true, powerPreference: "high-performance" });
    var K = null, env = null, sets = {}, views = [], th = o.theme === "light" ? "light" : "dark", dead = false, raf = 0, last = 0, clock = 0, cost = 0, dprMax = 2, half = false, tickN = 0, picks = {}, vec = null;
    var cam = new T.PerspectiveCamera(24, 16 / 9, 0.5, 70), look = new T.Vector3(), bufW = 0, bufH = 0;
    renderer.setPixelRatio(1);
    /* the full size at once: growing the canvas later, while shaders compile, stops the page for half a second */
    bufW = (window.devicePixelRatio || 1) > 1.25 ? 1760 : 1280; bufH = (window.devicePixelRatio || 1) > 1.25 ? 1240 : 760;
    renderer.setSize(bufW, bufH, false);
    renderer.outputColorSpace = T.SRGBColorSpace;
    renderer.toneMapping = T.NeutralToneMapping;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = T.PCFSoftShadowMap;
    renderer.localClippingEnabled = true; /* the box lab cuts the car with the box */
    env = studioEnv(renderer);
    K = kit(o);
    gl.addEventListener("webglcontextlost", function (e) { e.preventDefault(); if (!dead) { destroy(); if (o.fail) { o.fail(); } } });

    function set(kind) {
      if (sets[kind]) { return sets[kind]; }
      var s = new T.Scene(), d = S[kind](K), key = new T.SpotLight(0xfffaf2, 1, 0, 0.5, 0.95, 2), rim = new T.DirectionalLight(0xcfe4ff, 1), tint = new T.PointLight(TINT[kind], 1, 16, 2), hemi = new T.HemisphereLight(0xffffff, 0x3a4038, 1), open = !!OPEN[kind], floor;
      key.position.set(-6.8, 10.2, 4.6); if (open) { key.position.set(-4.6, 12, 5.2); } key.target.position.set(0.2, 0.4, 0); key.castShadow = true; key.shadow.mapSize.setScalar(open ? 1024 : 2048); key.shadow.camera.near = 5; key.shadow.camera.far = 24; key.shadow.bias = -0.0004; key.shadow.normalBias = 0.02; key.shadow.radius = 5;
      rim.position.set(5, 5, -8); tint.position.set(1.6, 3.4, -4.6);
      floor = new T.Mesh(new T.CircleGeometry(45, 64), open ? new T.ShadowMaterial() : new T.MeshStandardMaterial({ roughness: 0.9, metalness: 0, envMapIntensity: 0.3 })); floor.rotation.x = -PI / 2; floor.receiveShadow = true;
      /* a pool of the scene's colour on the floor behind the object */
      var pool = new T.Mesh(new T.PlaneGeometry(26, 20), new T.MeshBasicMaterial({ map: K.poolT, color: TINT[kind], transparent: true, depthWrite: false, toneMapped: false })); pool.rotation.x = -PI / 2; pool.position.set(0.8, 0.004, -4.2);
      if (open) { pool.scale.set(0.5, 0.42, 1); pool.position.set(0, 0.004, -0.6); }
      s.add(key, key.target, rim, tint, hemi, floor, pool, d.add);
      s.environment = env.texture;
      if (!open) { s.background = new T.Color(); s.fog = new T.Fog(0, 14, 27); }
      var bg = s.background;
      if (picks[kind] !== undefined && d.pick) { d.pick(picks[kind], true); }
      if (d.bare) { floor.visible = pool.visible = false; } /* it moves over the page: no ground of its own */
      sets[kind] = { s: s, d: d, open: open, fits: {}, key: key, rim: rim, tint: tint, pool: pool, hemi: hemi, floor: floor, bg: bg, ink: null, th: "" };
      return sets[kind];
    }
    /* prepares a scene ahead of its first picture, so that nothing stutters: built in a quiet moment, its shaders compiled in the
       background and its pictures sent to the graphics card one by one. Scenes are prepared one after another */
    var chain = Promise.resolve(), soon = {}, spare = doc.createElement("canvas").getContext("2d");
    function idle() { return new Promise(function (ok) { if (window.requestIdleCallback) { window.requestIdleCallback(ok, { timeout: 300 }); } else { setTimeout(ok, 20); } }); }
    function ready(kind) {
      if (soon[kind]) { return soon[kind]; }
      soon[kind] = chain = chain.then(idle).then(function () {
        if (dead) { return; }
        var q = set(kind), maps = [];
        dress(q);
        q.d.tick(q.d.still);
        q.s.traverse(function (e) { if (e.material && e.material.map && maps.indexOf(e.material.map) < 0) { maps.push(e.material.map); } });
        return renderer.compileAsync(q.s, cam).then(function () {
          return maps.reduce(function (p, m) { return p.then(idle).then(function () { if (!dead) { renderer.initTexture(m); } }); }, Promise.resolve());
        }).then(idle).then(function () {
          if (dead) { return; }
          draw(kind, 0, 64, 36, q.d.still, 0, 0, 1, spare); /* the first frame of a scene is the slow one: spent here, unseen */
          q.ready = true; go();
        });
      });
      return soon[kind];
    }
    function dress(q) {
      if (q.th === th) { return; }
      var c = THEMES[th];
      q.th = th;
      if (q.d.theme) { q.d.theme(th === "light"); }
      if (q.open) { q.floor.material.color.set(th === "light" ? 0x0a1c16 : 0x000000); q.floor.material.opacity = th === "light" ? 0.26 : 0.55; } else { q.bg.set(c.bg); q.s.fog.color.set(c.bg); q.floor.material.color.set(c.floor); } q.s.environmentIntensity = c.env;
      q.key.intensity = c.key; q.rim.intensity = c.rim; q.tint.intensity = c.tint; q.pool.material.opacity = q.open ? (th === "light" ? 0.2 : 0.26) : c.pool; q.pool.material.blending = th === "light" || q.open ? T.NormalBlending : T.AdditiveBlending; q.pool.material.needsUpdate = true; q.hemi.intensity = c.hemi;
    }
    /* the drawing style of a scene on or off. inked() promises it is ready: its shaders are compiled in the background first, so the
       switch never stops the page */
    var inks = null, tmpC = new T.Color(), tmpE = new T.Color();
    function ink(q, on) {
      var D = q.ink;
      if (!D && !on) { return; }
      if (!D) { inks = inks || inkKit(); D = q.ink = inkBuild(inks, q); }
      if (on && D.th !== th) {
        D.th = th;
        inks.line.color.set(INKS[th].line); inks.line.opacity = INKS[th].a; inks.hull.uniforms.c.value.set(INKS[th].line);
        D.mats.forEach(function (r) {
          if (r.map) { r.turn = r.map.userData.flip === th; r.ink.map = r.turn ? inks.flip(r.map) : r.map; return; }
          inkTone(r.src.color, th, r.ink.color);
        });
      } else if (on && inks.line.color.getHex() !== INKS[th].line) { inks.line.color.set(INKS[th].line); inks.line.opacity = INKS[th].a; inks.hull.uniforms.c.value.set(INKS[th].line); }
      if (D.on === on) { return; }
      D.on = on;
      D.parts.forEach(function (p) { p[0].material = on ? p[2] : p[1]; p[0].castShadow = on ? false : p[3]; });
      D.hide.forEach(function (e) { e.visible = !on; });
      D.extra.forEach(function (e) { e.visible = on; });
      D.sun.visible = D.sky.visible = on;
      q.key.visible = q.rim.visible = q.tint.visible = q.hemi.visible = q.pool.visible = q.floor.visible = !on;
      if (q.bg) { q.s.background = on ? null : q.bg; }
    }
    /* what moves in the studio look moves in the drawing: lamps that light up, a road that rolls */
    function inkSync(q) {
      q.ink.mats.forEach(function (r) {
        if (r.turn) { r.ink.map.offset.copy(r.map.offset); }
        if (!r.live || r.map) { return; }
        inkTone(r.src.color, th, r.ink.color);
        tmpE.copy(r.src.emissive); inkTone(tmpE, th, tmpC);
        r.ink.color.lerp(tmpC, c01(r.src.emissiveIntensity * 1.2));
      });
    }
    function inked(kind) {
      var q = set(kind);
      if (q.inkP) { return q.inkP; }
      return (q.inkP = ready(kind).then(idle).then(function () {
        if (dead) { return; }
        ink(q, true);
        var p = renderer.compileAsync(q.s, cam);
        ink(q, false);
        return p;
      }).then(function () { q.inkOK = true; }));
    }
    /* where the camera stands for an object without a background, so that all of it fits the shape of its place: worked out from the
       corners of its parts, so a longer list (a new role, a new certificate) still fits */
    function fit(q, asp, end) {
      var key = asp.toFixed(2) + (end || ""), pts, d = q.d, a = d.turn, b = d.tilt, B = [], m = new T.Box3(), i, k, r = 0, ty = Math.tan(12 * PI / 180) * (d.edge || 0.87), /* the share of the place it fills: the rest is for its shadow and the fade */ tx = ty * asp, c = new T.Vector3(), X, Y, lo, hi;
      if (q.fits[key]) { return q.fits[key]; }
      var undo = d.full && d.full(); /* the layers are measured taken apart */
      d.add.updateMatrixWorld(true);
      pts = d.room ? d.room(end).map(function (v) { return v.applyMatrix4(d.add.matrixWorld); }) : [];
      if (!pts.length) { d.add.traverse(function (e) { if (!e.isMesh) { return; } if (!e.geometry.boundingBox) { e.geometry.computeBoundingBox(); } m.copy(e.geometry.boundingBox); for (i = 0; i < 8; i++) { pts.push(new T.Vector3(i & 1 ? m.max.x : m.min.x, i & 2 ? m.max.y : m.min.y, i & 4 ? m.max.z : m.min.z).applyMatrix4(e.matrixWorld)); } }); }
      X = new T.Vector3(Math.cos(a), 0, -Math.sin(a)); Y = new T.Vector3(-Math.sin(a) * Math.sin(b), Math.cos(b), -Math.cos(a) * Math.sin(b)); /* the camera's right and up */
      var Z = new T.Vector3(Math.sin(a) * Math.cos(b), Math.sin(b), Math.cos(a) * Math.cos(b));
      B = pts.map(function (v) { return [v.dot(X), v.dot(Y), v.dot(Z)]; });
      r = 20; var cx = 0, cy = 0;
      for (k = 0; k < 12; k++) { /* centre what is seen, then step back until it fits */
        lo = [1e9, 1e9]; hi = [-1e9, -1e9];
        B.forEach(function (v) { var z = r - v[2], x = (v[0] - cx) / z, y = (v[1] - cy) / z; lo[0] = Math.min(lo[0], x); hi[0] = Math.max(hi[0], x); lo[1] = Math.min(lo[1], y); hi[1] = Math.max(hi[1], y); });
        cx += (lo[0] + hi[0]) / 2 * r; cy += (lo[1] + hi[1]) / 2 * r;
        r = Math.max(9, r * Math.max((hi[0] - lo[0]) / 2 / tx, (hi[1] - lo[1]) / 2 / ty));
      }
      if (undo) { undo(); }
      c.addScaledVector(X, cx).addScaledVector(Y, cy);
      return (q.fits[key] = [c.x, c.y, c.z, r, a, b, 0, true]);
    }
    /* an object that grows (the box lab) is seen from between two such places */
    function stand(q, asp) {
      if (!q.d.mix) { return fit(q, asp, q.d.view && q.d.view()); }
      var a = fit(q, asp, 0), b = fit(q, asp, 1), k = q.d.mix();
      return a.map(function (v, i) { return i < 7 ? lerp(v, b[i], k) : v; });
    }
    /* free: the part of the view the words leave open, as [x, y, width, height] in shares: the object is centred there and fits it */
    function aim(shot, asp, yaw, pitch, zoom, w, h, free) {
      /* a card's framing (seventh number): the object is lifted by that share of the height, which leaves room for the words */
      if (free) {
        var fr = shot[3] * Math.max(1 / free[3], 1.66 / (asp * free[2])) * (zoom || 1), fa = shot[4] + yaw, fb = Math.max(0.04, Math.min(1.2, shot[5] + pitch));
        look.set(shot[0], shot[1], shot[2]);
        cam.position.set(look.x + Math.sin(fa) * Math.cos(fb) * fr, look.y + Math.sin(fb) * fr, look.z + Math.cos(fa) * Math.cos(fb) * fr); cam.lookAt(look);
        cam.fov = 24; cam.aspect = asp;
        cam.setViewOffset(w, h, (0.5 - free[0] - free[2] / 2) * w, (0.5 - free[1] - free[3] / 2) * h, w, h);
        return;
      }
      var up = shot[6] || 0, a = shot[4] + yaw, b = Math.max(0.04, Math.min(1.2, shot[5] + pitch)), r = shot[3] * (shot[7] ? 1 : up ? Math.max(0.86, 0.77 / asp) : Math.max(1, 1.7 / asp)) * (zoom || 1), fov = up ? 30 : 24;
      look.set(shot[0], shot[1], shot[2]);
      cam.position.set(look.x + Math.sin(a) * Math.cos(b) * r, look.y + Math.sin(b) * r, look.z + Math.cos(a) * Math.cos(b) * r);
      cam.lookAt(look);
      if (up) { cam.setViewOffset(w, h, 0, h * up, w, h); } else if (cam.view && cam.view.enabled) { cam.clearViewOffset(); }
      if (cam.aspect !== asp || cam.fov !== fov) { cam.aspect = asp; cam.fov = fov; cam.updateProjectionMatrix(); }
    }
    /* draws into the lower left of the shared canvas (which only ever grows) and copies that part out */
    function draw(kind, shot, w, h, t, yaw, pitch, zoom, out, drawn, v) {
      var q = set(kind);
      dress(q);
      ink(q, !!(drawn && q.inkOK));
      if (w > bufW || h > bufH) { bufW = Math.max(w, bufW); bufH = Math.max(h, bufH); renderer.setSize(bufW, bufH, false); }
      if (q.d.part) { q.d.part(v ? v.opt.part || 0 : 0); }
      if (q.open) { shot = stand(q, w / h); }
      q.d.tick(t);
      if (q.d.tone) { q.tint.color.copy(q.d.tone); q.pool.material.color.copy(q.d.tone); }
      shot = q.open || Array.isArray(shot) ? shot : shot === "card" ? CARD[kind] : q.d.shots[shot] || q.d.shots[0];
      var pose = [shot, w / h, yaw, pitch, zoom, w, h, v && v.opt.free ? v.opt.free() : null];
      aim.apply(null, pose); if (v) { v.pose = pose; }
      if (q.s.fog) { q.s.fog.near = cam.position.length() + 1.5; q.s.fog.far = q.s.fog.near + 13; }
      if (q.open || (q.ink && q.ink.on)) { out.clearRect(0, 0, w, h); }
      if (q.ink && q.ink.on) { inkSync(q); inks.hull.uniforms.px.value = 1.5 * Math.min(1.6, Math.max(1, h / 520)) * 2 * Math.tan(cam.fov * PI / 360) / h; }
      renderer.setViewport(0, 0, w, h); renderer.setScissor(0, 0, w, h); renderer.setScissorTest(true);
      renderer.render(q.s, cam);
      out.drawImage(gl, 0, bufH - h, w, h, 0, 0, w, h);
    }

    /* a still picture of a scene (shot 0) or of one of its close-ups (1 to 3), as a canvas; drawn: in the drawing style (after inked()), at: a moment */
    function snap(kind, shot, w, h, drawn, at) {
      if (dead || !S[kind]) { return null; }
      var c = doc.createElement("canvas"); c.width = w; c.height = h;
      draw(kind, shot || 0, w, h, at === undefined ? set(kind).d.still : at, 0, 0, 1, c.getContext("2d"), drawn);
      return c;
    }

    /* the pointer in the scene: the ray under it, the part it can take hold of ([object, what it chooses, the rail it slides on]), and how
       far along a rail it is. The camera is shared, so it is first put back where this view had it */
    var caster = new T.Raycaster(), ndc = new T.Vector2(), ra = new T.Vector3(), rb = new T.Vector3();
    function rayAt(v, e) {
      var r = v.c.getBoundingClientRect();
      if (!v.pose || !r.width) { return null; }
      aim.apply(null, v.pose); cam.updateMatrixWorld();
      ndc.set((e.clientX - r.left) / r.width * 2 - 1, 1 - (e.clientY - r.top) / r.height * 2);
      caster.setFromCamera(ndc, cam);
      return caster;
    }
    function partAt(v, e) {
      var d = sets[v.kind] && sets[v.kind].d, ray = d && d.hit && d.hit.length && rayAt(v, e), h, o, i;
      if (!ray) { return null; }
      h = ray.intersectObjects(d.hit.map(function (q) { return q[0]; }), true).filter(function (q) { for (var p = q.object; p; p = p.parent) { if (!p.visible) { return false; } } return !q.object.isSprite; })[0];
      for (o = h && h.object; o; o = o.parent) { for (i = 0; i < d.hit.length; i++) { if (d.hit[i][0] === o) { return d.hit[i]; } } }
      return null;
    }
    function railAt(v, e, rail) {
      var r = v.c.getBoundingClientRect(), dx, dy;
      aim.apply(null, v.pose); cam.updateMatrixWorld(); rail[2].updateMatrixWorld(true);
      rail[2].localToWorld(ra.fromArray(rail[0])).project(cam); rail[2].localToWorld(rb.fromArray(rail[1])).project(cam);
      dx = (rb.x - ra.x) * r.width / 2; dy = (ra.y - rb.y) * r.height / 2;
      return c01(((e.clientX - r.left - (ra.x + 1) / 2 * r.width) * dx + (e.clientY - r.top - (1 - ra.y) / 2 * r.height) * dy) / (dx * dx + dy * dy || 1));
    }
    /* a living view. drag: turn it by hand (the case study); otherwise it leans towards the pointer */
    function attach(host, kind, opt) {
      if (dead || !S[kind]) { return null; }
      var c = doc.createElement("canvas"), v = { host: host, c: c, x: c.getContext("2d", { alpha: !!OPEN[kind] || !!(opt && opt.ctl) }), kind: kind, seen: false, hot: false, yaw: 0, pitch: 0, ty: 0, tp: 0, w: 0, h: 0, t: -1, drawn: false, grab: null, shot: opt && opt.card ? "card" : 0, still: !!(opt && opt.still), fixed: !!(opt && opt.fixed), marks: opt && opt.marks, ctl: !!(opt && opt.ctl), paused: false, glide: false, sh: null, to: 0, tw: null };
      v.opt = opt || {};
      c.className = "s3"; c.setAttribute("aria-hidden", "true");
      host.appendChild(c);
      v.io = new IntersectionObserver(function (en) { v.seen = en[en.length - 1].isIntersecting; go(); }, { rootMargin: "80px" });
      v.io.observe(host);
      v.ro = new ResizeObserver(function () { v.w = 0; v.drawn = false; go(); }); v.ro.observe(host);
      var zone = (opt && opt.zone) || host;
      zone.addEventListener("pointermove", function (e) {
        var r = host.getBoundingClientRect(), px, py, d = v.opt.play && sets[kind] && sets[kind].ready ? sets[kind].d : null;
        if (d && v.hold) { d.play.turn(railAt(v, e, v.hold[2])); v.glide = true; go(); if (v.opt.play) { v.opt.play(); } return; }
        if (d && !v.grab && e.pointerType === "mouse" && !v.paused) {
          c.classList.toggle("is-part", !!partAt(v, e));
          if (d.over && d.over(rayAt(v, e), v.opt.part)) { v.drawn = false; v.glide = true; go(); }
        }
        if (v.grab) { v.ty = Math.max(-0.95, Math.min(0.95, v.grab.y - (e.clientX - v.grab.x) / r.width * 2.2)); if (e.pointerType === "mouse") { v.tp = Math.max(-0.2, Math.min(0.5, v.grab.p + (e.clientY - v.grab.yy) / r.height * 0.9)); } v.drawn = false; v.glide = true; go(); return; }
        if (e.pointerType !== "mouse" || v.still || v.fixed || v.marks || (opt && opt.drag && v.turned)) { return; }
        px = c01((e.clientX - r.left) / r.width) - 0.5; py = c01((e.clientY - r.top) / r.height) - 0.5;
        v.ty = -px * 0.42; v.tp = py * 0.16; v.hot = v.glide = true; go();
      });
      zone.addEventListener("pointerleave", function () { v.hot = false; if (v.opt.play && sets[kind] && sets[kind].d.over && caster) { caster.ray.origin.set(0, 99, 0); caster.ray.direction.set(0, 1, 0); if (sets[kind].d.over(caster, v.opt.part)) { v.drawn = false; v.glide = true; go(); } } if (!v.grab && !v.turned) { v.ty = v.tp = 0; v.glide = true; go(); } });
      if (opt && opt.drag) {
        c.classList.add("s3--drag");
        c.addEventListener("pointerdown", function (e) { if (e.pointerType === "mouse" && e.button) { return; }
          var part = v.opt.play && !v.paused ? partAt(v, e) : null, pl;
          if (part) { /* a part of the scene: chosen by a press, and slid along its rail if it has one */
            pl = sets[kind].d.play; e.preventDefault();
            if (part[1] >= 0 && pl.m !== part[1]) { pl.set(part[1]); }
            if (part[2]) { v.hold = part; c.classList.add("is-grab"); try { c.setPointerCapture(e.pointerId); } catch (er) {} }
            v.glide = true; go(); v.opt.play(); return;
          }
          v.grab = { x: e.clientX, yy: e.clientY, y: v.ty, p: v.tp }; v.turned = true; v.hot = true; c.classList.add("is-grab"); try { c.setPointerCapture(e.pointerId); } catch (er) {} if (opt.onDrag) { opt.onDrag(); } });
        ["pointerup", "pointercancel"].forEach(function (n) { c.addEventListener(n, function () { v.grab = v.hold = null; c.classList.remove("is-grab"); }); });
      }
      views.push(v);
      ready(kind).then(function () { if (!dead && opt && opt.done) { opt.done(); } });
      go();
      if (v.ctl) { return handle(v); }
      if (!v.fixed) { return v; }
      /* an object that moves only when told to (the layers, by the scroll): open() draws it at once and says where its callout lines
         start, so the lines and the picture never part */
      return { ready: function () { return !dead && !!(sets[kind] && sets[kind].ready); }, open: function (g, want) {
        var d = sets[kind].d, k = g.join();
        d.mode(g);
        if (v.k !== k || !v.drawn) { v.k = k; paint(v, 0); } else { return v.at; }
        if (!v.w) { return null; }
        d.add.updateMatrixWorld(true); vec = vec || new T.Vector3();
        return (v.at = want.map(function (q) { d.pin(q[0], q[1], vec).project(cam); return [(vec.x + 1) / 2, (1 - vec.y) / 2]; }));
      } };
    }
    /* a view with controls (js/boxlab.js; look: the moment that shows each close-up best): everything it shows follows from one value, the moment in the scene's loop (or, in the box lab,
       the space around the car), so it can be played, stepped and scrubbed. opt.frame is called after every picture with the places of the
       scene's anchors, in shares of the view */
    function handle(v) {
      var d = null, L = 1, H;
      function touch() { v.drawn = false; v.glide = true; go(); }
      H = { ready: false, len: 1, steps: [], time: function () { return v.t < 0 ? 0 : v.t % L; }, playing: function () { return !v.paused && !v.still; },
        play: function (on) { v.paused = !on; v.tw = null; go(); },
        seek: function (t) { v.tw = null; v.t = Math.max(0, Math.floor(Math.max(0, v.t) / L)) * L + Math.min(L - 0.001, Math.max(0, t)); touch(); },
        /* runs to a moment instead of jumping; dir -1 goes back, 1 forward (over the end of the loop if need be) */
        run: function (t, dir) {
          var at = Math.max(0, v.t), to = Math.floor(at / L) * L + t;
          v.paused = true;
          if (dir > 0 && to < at + 0.01) { to += L; } else if (dir < 0 && to > at - 0.01) { to -= L; }
          if (to < 0) { to += L; at += L; v.t = at; }
          if (v.still) { v.t = to; } else { v.tw = { a: at, b: to, k: 0, d: Math.min(1.5, 0.45 + Math.abs(to - at) * 0.22) }; }
          touch();
        },
        shot: function (k) { v.to = k; if (!v.sh) { v.sh = d.shots[0].slice(); } v.ty = v.tp = 0; v.turned = !!k; touch(); },
        ink: function (on) { return on ? inked(v.kind).then(function () { v.ink = true; touch(); }) : Promise.resolve().then(function () { v.ink = false; touch(); }); },
        /* the play of a scene (player): choose a thing to show, turn its dial. watch(false) lets a view rest while another card is in front */
        choose: function (m) { d.play.set(m); touch(); }, turn: function (x) { d.play.turn(x); touch(); }, chosen: function () { return d.play.m; }, value: function () { return d.play.value(); }, info: function () { return d.play; },
        watch: function (on) { v.paused = !on; if (on) { touch(); } },
        set: function (m, a) { if (d) { d.set(m, a); v.drawn = false; go(); } } };
      ready(v.kind).then(function () { if (dead) { return; } d = sets[v.kind].d; L = H.len = d.len || 1; H.look = d.look || [d.still, d.still, d.still]; H.steps = d.steps || []; H.ready = true; if (!d.len) { v.paused = true; } if (v.opt.use) { v.opt.use(H); } });
      return H;
    }
    function anchors(v) {
      var q = sets[v.kind].d;
      vec = vec || new T.Vector3();
      q.add.updateMatrixWorld(true);
      return q.pins.map(function (p) { if (typeof p === "function") { p(vec); } else { p[0].localToWorld(vec.set(p[1], p[2], p[3])); } vec.project(cam); return [(vec.x + 1) / 2, (1 - vec.y) / 2]; });
    }
    /* for js/robot.js. scene: what a scene lets itself be told; cubeAt: the cube of the wall under a pointer; spot: where cube k stands on the
       screen, as its middle and its width, in pixels of the window */
    function scene(kind) { return !dead && sets[kind] && sets[kind].ready ? sets[kind].d : null; }
    function cubeAt(v, e) { var p = scene(v.kind) && partAt(v, e); return p ? p[1] : -1; }
    function spot(v, k) {
      var d = scene(v.kind), r = v.c.getBoundingClientRect(), a = new T.Vector3(), b = new T.Vector3(), g, u;
      if (!d || !v.pose || !r.width) { return null; }
      aim.apply(null, v.pose); cam.updateMatrixWorld(); d.add.updateMatrixWorld(true);
      if (d.tiles) { u = d.tiles[k].userData; g = 0.66 * u.s; a.set(u.home.x, u.home.y, 0.43 * u.s); b.copy(a); a.y -= g; b.y += g; d.add.localToWorld(a); d.add.localToWorld(b); }
      else { d.tile.localToWorld(a.set(0, -0.66, 0.43)); d.tile.localToWorld(b.set(0, 0.66, 0.43)); }
      a.project(cam); b.project(cam);
      return { x: r.left + (a.x + b.x + 2) / 4 * r.width, y: r.top + (2 - a.y - b.y) / 4 * r.height, size: Math.abs(b.y - a.y) / 2 * r.height };
    }
    function wake(v) { v.drawn = false; v.glide = true; go(); }
    /* shows group n of the skills on the blocks, or certificate n on the stand */
    function pick(kind, n) {
      picks[kind] = n;
      if (!sets[kind] || !sets[kind].d.pick) { return; }
      var still = views.some(function (v) { return v.kind === kind && v.still; });
      sets[kind].d.pick(n, still || !views.some(function (v) { return v.kind === kind && v.seen; }));
      views.forEach(function (v) { if (v.kind === kind && (v.still || !v.seen)) { v.drawn = false; } }); go();
    }
    /* lifts part i of an object (-1: none) */
    function hot(kind, i) {
      if (dead || !sets[kind] || !sets[kind].d.hot) { return; }
      var still = views.some(function (v) { return v.kind === kind && v.still; });
      sets[kind].d.hot(i, still);
      views.forEach(function (v) { if (v.kind === kind) { v.hot = i >= 0; if (v.still) { v.drawn = false; } } }); go();
    }
    function paint(v, dt) {
      var r = v.host, d = Math.min(window.devicePixelRatio || 1, dprMax, OPEN[v.kind] ? 1.5 : 2), k, pl = v.opt.play && sets[v.kind].d.play;
      d = Math.min(d, bufW / Math.max(1, r.clientWidth), bufH / Math.max(1, r.clientHeight)); /* never more than the shared canvas holds */
      if (!v.w) { v.w = Math.round(r.clientWidth * d); v.h = Math.round(r.clientHeight * d); if (v.w < 2 || v.h < 2) { v.w = 0; return; } v.c.width = v.w; v.c.height = v.h; }
      k = v.still || v.fixed ? 1 : 1 - Math.exp(-dt * 7);
      v.yaw += (v.ty - v.yaw) * k; v.pitch += (v.tp - v.pitch) * k;
      if (v.ctl && Math.abs(v.ty - v.yaw) + Math.abs(v.tp - v.pitch) < 0.002) { v.yaw = v.ty; v.pitch = v.tp; }
      if (v.t < 0) { v.t = sets[v.kind].d.still; } else if (v.tw) { v.tw.k = Math.min(1, v.tw.k + dt / v.tw.d); v.t = lerp(v.tw.a, v.tw.b, sm(v.tw.k)); if (v.tw.k >= 1) { v.tw = null; } }
      else if (!v.still && !v.fixed && !v.paused) { v.t += dt * (pl && pl.rate ? pl.rate() : 1); }
      if (pl) { pl.ease(dt, v.still); }
      if (v.sh) { /* the camera glides to the chosen close-up */
        var goal = sets[v.kind].d.shots[v.to], far = 0, kk = v.still ? 1 : 1 - Math.exp(-dt * 5.5);
        v.sh = v.sh.map(function (n, i) { var e = goal[i] - n; far = Math.max(far, Math.abs(e)); return Math.abs(e) < 0.002 ? goal[i] : n + e * kk; });
        v.shot = v.sh; if (far < 0.002 && !v.to) { v.sh = null; v.shot = 0; }
      }
      v.glide = !!(v.tw || (pl && pl.moving) || (v.sh && far > 0.002) || Math.abs(v.ty - v.yaw) + Math.abs(v.tp - v.pitch) > 0.002);
      draw(v.kind, v.shot, v.w, v.h, v.t, v.yaw + (v.still || v.fixed || v.marks ? 0 : 0.05 * Math.sin(v.t * 0.35)), v.pitch, 1, v.x, v.ink, v);
      if (v.ctl && v.opt.frame) { v.opt.frame(anchors(v), v.t); }
      if (v.marks && v.mk !== v.w + "x" + v.h && sets[v.kind].d.marks) { /* where the parts are, in shares of the place; the view holds still, so once per size is enough */
        v.mk = v.w + "x" + v.h; vec = vec || new T.Vector3(); sets[v.kind].d.add.updateMatrixWorld(true);
        v.marks(sets[v.kind].d.marks.map(function (l) {
          var b = [1, 1, 0, 0];
          l.forEach(function (p) { vec.copy(p); sets[v.kind].d.add.localToWorld(vec).project(cam); var x = c01((vec.x + 1) / 2), y = c01((1 - vec.y) / 2); b = [Math.min(b[0], x), Math.min(b[1], y), Math.max(b[2], x), Math.max(b[3], y)]; });
          return b;
        }));
      }
      if (!v.drawn) { v.drawn = true; if (!v.c.classList.contains("is-on")) { v.c.classList.add("is-on"); } }
    }
    function frame(now) {
      raf = 0;
      if (dead) { return; }
      var dt = last ? Math.min(0.1, (now - last) / 1000) : 1 / 60, list = views.filter(function (v) { return v.seen && sets[v.kind] && sets[v.kind].ready && ((!v.still && !v.fixed && !v.paused) || !v.drawn || v.glide); }), t0, ms;
      if (!list.length || doc.hidden) { last = 0; return; }
      /* 30 frames a second is enough for calm motion; the one under the pointer gets every frame */
      tickN++;
      clock += dt; last = now;
      t0 = performance.now();
      list.forEach(function (v) {
        v.acc = (v.acc || 0) + dt;
        if (v.drawn && !v.hot && !v.grab && !v.glide && (v.acc < (half ? 0.062 : 0.03))) { return; }
        paint(v, v.acc); v.acc = 0;
      });
      ms = performance.now() - t0;
      /* long frames: fewer pixels first, then fewer frames */
      cost = cost * 0.94 + Math.max(ms, dt * 1000 - 17) * 0.06;
      if (tickN > 50 && cost > 22) { cost = 8; tickN = 0; if (dprMax > 1) { dprMax = dprMax > 1.5 ? 1.5 : 1; views.forEach(function (v) { v.w = 0; }); } else { half = true; } }
      raf = requestAnimationFrame(frame);
    }
    function go() { if (!raf && !dead) { raf = requestAnimationFrame(frame); } }
    function vis() { if (!doc.hidden) { last = 0; go(); } }
    doc.addEventListener("visibilitychange", vis);

    /* lets go of views whose place has left the page */
    function sweep() { views = views.filter(function (v) { if (v.host.isConnected) { return true; } v.io.disconnect(); v.ro.disconnect(); return false; }); }
    function theme(t) { th = t === "light" ? "light" : "dark"; views.forEach(function (v) { v.drawn = false; if (v.w && v.seen && v.t >= 0) { paint(v, 0); } }); go(); }
    function destroy() {
      if (dead) { return; }
      dead = true;
      cancelAnimationFrame(raf);
      doc.removeEventListener("visibilitychange", vis);
      views.forEach(function (v) { v.io.disconnect(); v.ro.disconnect(); if (v.c.parentNode) { v.c.parentNode.removeChild(v.c); } });
      views = [];
      Object.keys(sets).forEach(function (k) { sets[k].s.traverse(function (e) { if (e.geometry) { e.geometry.dispose(); } if (e.material) { e.material.dispose(); } }); if (sets[k].ink) { sets[k].ink.parts.forEach(function (p) { p[1].dispose(); p[2].dispose(); }); } });
      if (inks) { inks.ramp.dispose(); inks.line.dispose(); inks.hull.dispose(); }
      made.forEach(function (t) { t.dispose(); }); made = [];
      env.dispose(); renderer.dispose();
    }
    return { attach: attach, scene: scene, cubeAt: cubeAt, spot: spot, wake: wake, ready: ready, inked: inked, dead: function () { return dead; }, pick: pick, hot: hot, snap: snap, theme: theme, sweep: sweep, destroy: destroy };
  }
  window.SanjidScenes = { create: create, has: function (k) { return !!S[k]; }, kinds: Object.keys(S) };
})();
