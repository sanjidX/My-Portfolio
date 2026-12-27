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
   All words come from work.scenes in js/content.js. The sets of the second half of the home page (figures, layers, skills, career,
   degrees, certs) are described where they are built.
   --------------------------------------------------------------------------------------------------------------------------- */
(function () {
  "use strict";
  var T = null, doc = document, PI = Math.PI;
  var MINT = 0xffd23f, AMBER = 0xf2b65e, VIOLET = 0xab9dff, RED = 0xff5568, IVORY = 0xf0ece1, INK = "#0b0d10";
  var THEMES = {
    dark: { env: 0.8, hemi: 0.34, key: 640, rim: 2.6, tint: 120 },
    light: { env: 0.78, hemi: 0.8, key: 520, rim: 1.2, tint: 26 }
  };
  /* each set stands in a room of its own colour (--rm-… in css/style.css, one per theme) and labels things in its own signal colour */
  var TINT = { video: 0x8f7dff, noise: 0x3fdc95, transcript: 0xffa53d, context: 0xff4d68, voice: 0x2fc9bd, dataset: 0x4f9dff,
    figures: 0xffffff, layers: 0xff4d68, skills: 0x2fc9bd, career: 0x8f7dff, degrees: 0xffa53d, certs: 0x4f9dff };
  var SIG = { video: 0xffd23f, noise: 0x6ff0ab, transcript: 0xffe3b0, context: 0x9be8c4, voice: 0x74f2e2, dataset: 0xffd23f, portrait: 0xffd23f,
    figures: 0xffd23f, layers: 0xffd23f, skills: 0x74f2e2, career: 0xffd23f, degrees: 0xffe3b0, certs: 0xffd23f };
  /* the sets that stand in a room named after another one */
  var ROOM = { figures: "studio", layers: "context", skills: "voice", career: "video", degrees: "transcript", certs: "dataset" };
  var FLOOR = { dark: 0.62, light: 0.6 }; /* the floor under the lights, next to the colour of the room */
  function roomsNow() { /* the room colours of the current theme, from the stylesheet */
    var cs = window.getComputedStyle(doc.documentElement), r = {};
    ["studio", "video", "noise", "transcript", "context", "voice", "dataset"].forEach(function (k) { r[k] = cs.getPropertyValue("--rm-" + k).trim(); });
    return r;
  }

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
    K.font = function (px, w, fam) { if (fam === "wide") { return (w || 700) + " expanded " + px + "px " + F.sans; } return (w || 600) + " " + px + "px " + (F[fam || "sans"] || "sans-serif"); };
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

  /* a set as the picture behind a page's heading: [target x, y, z, distance, turn, tilt] */
  var HEAD = { video: [0.4, 0.9, 0, 15.5, 0.06, 0.24], voice: [0.2, 1.55, 0, 15.5, 0.06, 0.2], context: [0, 1.75, 0.1, 15, -0.08, 0.14], dataset: [0.5, 0.6, 0.3, 15, 0.04, 0.42], noise: [0, 1.5, 0.3, 15, 0.1, 0.22], transcript: [0.2, 1.4, 0.6, 15.5, 0.1, 0.26],
    skills: [0, 2.3, 0, 16, 0, 0.1], career: [0, 1.9, 0, 15.5, 0, 0.2], degrees: [0, 1.6, 0.2, 15.5, 0, 0.24], certs: [-0.9, 0.9, 0, 18.5, 0, 0.27] };

  Object.keys(HEAD).forEach(function (k) { HEAD[k].hd = true; });

  /* one softbox room, seen only in reflections */
  function studioEnv(renderer) {
    var s = new T.Scene(), pm = new T.PMREMGenerator(renderer), g = new T.BoxGeometry(1, 1, 1), rt;
    function panel(c, k, x, y, z, w, h, d) { var m = new T.Mesh(g, new T.MeshBasicMaterial({ color: new T.Color(c).multiplyScalar(k) })); m.position.set(x, y, z); m.scale.set(w, h, d); s.add(m); }
    var room = new T.Mesh(g, new T.MeshBasicMaterial({ color: 0x2b3036, side: T.BackSide })); room.scale.set(24, 14, 24); s.add(room);
    panel(0xfff7ea, 9, -3, 6.6, 1, 8, 0.1, 5);
    panel(0xffffff, 6, -11, 2, 3, 0.1, 6, 4);
    panel(0xffffff, 4, 11, 2.5, -3, 0.1, 5, 3);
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
    road.repeat.set(1, 1);
    var rm = K.mesh(new T.PlaneGeometry(3.3, LEN - 0.16), new T.MeshStandardMaterial({ map: road, roughness: 0.82 }), 0, 0.424, 0); rm.rotation.x = -PI / 2; rm.castShadow = false; R.add(rm);
    var kerb = K.phys(0x8d938f, 0.8);
    [-1, 1].forEach(function (s) { R.add(K.mesh(rbox(0.44, 0.14, LEN - 0.12, 0.04), kerb, s * 1.89, 0.47, 0)); });

    /* street lamps and trees pass by; they grow in at the far end and shrink away at the near end */
    var passing = [], leaf = K.phys(0x3f7d5e, 0.85), leaf2 = K.phys(0x5a9a72, 0.85), warm = K.lit(0xffd9a0, 1.6);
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

    /* the car, rear towards us */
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
    car.scale.setScalar(0.79); car.position.set(0.8, 0.43, -0.35);
    R.add(car);

    /* a CNG auto-rickshaw ahead in the other lane */
    var cng = new T.Group(), green = K.phys(0x1f8f5a, 0.4, 0, { clearcoat: 0.7 });
    cng.add(K.mesh(loft([[-1, 0.2, 0.3, 0.62, 3], [-0.8, 0.4, 0.24, 0.78, 3.4], [-0.3, 0.56, 0.22, 0.72, 4.5], [0.7, 0.58, 0.22, 0.78, 5], [0.86, 0.52, 0.28, 0.72, 4]], 36), green),
      K.mesh(loft([[-0.62, 0.42, 1.28, 1.36, 3], [-0.4, 0.55, 1.24, 1.46, 4], [0.6, 0.57, 1.2, 1.48, 4.4], [0.84, 0.5, 1.18, 1.36, 3.4]], 36), green),
      K.mesh(loft([[-0.6, 0.4, 0.7, 1.3, 4, 0.05], [0.72, 0.53, 0.7, 1.3, 6, 0.02], [0.8, 0.49, 0.72, 1.28, 6, 0.02]], 36), K.glass), K.mesh(rbox(0.5, 0.1, 0.04, 0.02), K.ivory, 0, 0.45, 0.88));
    [[-0.46, 0.62], [0.46, 0.62], [0, -0.72]].forEach(function (q) { cng.add(K.mesh(new T.CylinderGeometry(0.21, 0.21, 0.13, 24).rotateZ(PI / 2), K.rubber, q[0], 0.21, q[1])); });
    cng.scale.setScalar(0.72); R.add(cng);

    /* the 3D box and its label */
    var boxM = K.lit(MINT, 0.9), box = K.bbox(1.74, 1.22, 3.5, boxM, 0.05); box.position.set(0.8, 1.04, -0.33); R.add(box);
    var lab = K.tag(W.brake, K.mint, INK, 0.36); lab.position.set(0.8, 1.9, 1.45); R.add(lab);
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
      x.fillStyle = "#dfe4e1"; x.font = K.font(34, 500); x.textAlign = "center"; x.fillText(W.accel, 190, 178); x.fillText(W.corner, 850, 178); x.fillStyle = "#6fe3a9"; x.font = K.font(34, 600); x.fillText(W.brake, 520, 178);
    });
    var td = K.decal(4.1, 0.8, tk); td.rotation.x = -PI / 2; td.position.y = 0.203; tl.add(td);
    var evs = [[-1.3, 0.62, K.amber], [0.02, 0.95, K.mint], [1.35, 0.62, K.amber]].map(function (e) { var m = K.mesh(new T.CapsuleGeometry(0.075, e[1] - 0.15, 8, 16).rotateZ(PI / 2), e[2], e[0], 0.28, 0); tl.add(m); return m; });
    var ph = K.group(0, 0.42, 0, K.mesh(rbox(0.035, 0.5, 0.035, 0.015, 1), K.ivory), K.mesh(new T.SphereGeometry(0.085, 24, 16), K.ivory, 0, 0.3, 0)); tl.add(ph);

    return { add: G, still: 3.6,
      shots: [[0.45, 0.7, 0.1, 13.8, 0, 0.4], [0.75, 0.95, -1, 6.9, -0.36, 0.3], [-3, 1.75, 1.7, 4.2, -0.3, 0.1], [2.75, 0.3, 2.2, 5.6, 0.3, 0.62]],
      tick: function (t) {
        var c = t % 9, b = sm(seg(c, 2.1, 2.45)) * (1 - sm(seg(c, 6.2, 6.8))), on = settle(seg(c, 2.35, 3.05)) * (1 - sm(seg(c, 6.4, 6.8)));
        /* distance driven: slower while braking, the same at the start and end of every loop (whole road lengths) */
        var u = c / 9, dist = (u + 0.07 * Math.sin(u * PI * 2)) * 3 + Math.floor(t / 9) * 3;
        road.offset.y = dist % 1;
        passing.forEach(function (q) { var p = (q[1] + dist) % 1, k = sm(seg(p, 0, 0.09)) * (1 - sm(seg(p, 0.9, 0.99))); q[0].position.z = (p - 0.5) * (LEN - 0.4); q[0].scale.setScalar(Math.max(0.001, k)); });
        car.rotation.x = b * -0.022 + Math.sin(t * 9) * 0.0012; car.position.z = -0.35 + b * 0.18; car.position.y = 0.43 + Math.sin(t * 7.3) * 0.003;
        cng.position.set(-0.78, 0.43, -2 - 0.3 * Math.sin(u * PI * 2)); box2.position.set(-0.78, 1.0, cng.position.z);
        brake.emissiveIntensity = 0.25 + 1.5 * b;
        car.children.forEach(function (e) { if (e.isSprite) { e.material.opacity = 0.02 + 0.3 * b; } });
        box.scale.setScalar(Math.max(0.001, 1.16 - 0.16 * on)); box.visible = lab.visible = on > 0.02; box.position.z = car.position.z + 0.02;
        lab.scale.setScalar(Math.max(0.001, on)); lab.position.z = car.position.z + 1.8;
        ph.position.x = lerp(-1.95, 1.95, u); evs[1].scale.set(1, 1 + 0.5 * on, 1 + 0.5 * on);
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
    return { add: G, still: 7.6,
      shots: [[0, 1.5, 0.3, 13.2, 0, 0.27], [-1.5, 0.8, 0.5, 6.6, -0.32, 0.36], [0.2, 0.55, 0.7, 5.2, 0.1, 0.44], [-0.9, 0.25, 2.1, 5.6, -0.2, 0.56]],
      tick: function (t) {
        var u = (t % 10) / 10, sw = u * 1.16 - 0.08, hx = sw * (NX - 1), x, z, k = 0, h, f;
        pane.position.x = px(hx); pane.visible = sw > 0 && sw < 1;
        for (z = 0; z < NZ; z++) {
          for (x = 0; x < NX; x++) {
            h = height(x, z, t); f = Math.max(0, 1 - Math.abs(x - hx + 1.5) / 3);
            h *= 1 + 0.16 * f;
            dum.position.set(px(x), 0.21 + h / 2, -0.95 + z * 0.262); dum.scale.set(1, h, 1); dum.updateMatrix(); bars.setMatrixAt(k, dum.matrix);
            if (x >= A && x < B) { col.copy(cb).lerp(ca, c01(h * 2)); } else { col.copy(cd).lerp(cm, c01(h * 0.95)); }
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
      return { n: nd, k: k };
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
    return { add: G, still: 4.2,
      shots: [[0.3, 1.32, 0.6, 14.2, 0, 0.32], [0.35, 0.35, 1.9, 5.6, 0.12, 0.72], [-0.2, 0.95, 0.3, 6.4, 0.24, 0.3], [0.6, 0.25, 2.6, 4.4, 0.44, 0.62]],
      tick: function (t) {
        var who = sm(seg((t % 7), 2.9, 3.2)) * (1 - sm(seg((t % 7), 6.6, 7))), l = 0.8 - 0.1 * Math.sin(t * 0.12), r = 0.56 + 0.1 * Math.sin(t * 0.12);
        reels[0].pack.scale.set(l, l, 1); reels[1].pack.scale.set(r, r, 1);
        reels[0].sp.rotation.z = -t * 0.9 / l; reels[1].sp.rotation.z = -t * 0.9 / r;
        needles.forEach(function (q) { var on = q.k ? who : 1 - who, a = 0.16 + on * (0.42 + 0.2 * Math.abs(Math.sin(t * 5.1 + q.k)) + 0.14 * Math.sin(t * 11.3)); q.n.rotation.z = lerp(0.72, -0.72, c01(a)); });
        paper.offset.y = (t * 0.028) % 1;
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
      })); face.position.z = 0.314; g.add(face);
      /* the tone of voice: calm or sharp */
      var tp = []; for (i = 0; i <= 60; i++) { var u = i / 60, k = Math.sin(u * PI); tp.push(new T.Vector3((u - 0.5) * 2.3, bad ? k * 0.34 * (i % 4 === 1 ? 1 : i % 4 === 3 ? -1 : 0) * (0.6 + 0.4 * rnd(i)) : k * 0.13 * Math.sin(u * PI * 6), 0)); }
      var tone = K.mesh(new T.TubeGeometry(new T.CatmullRomCurve3(tp, false, "catmullrom", bad ? 0.05 : 0.5), 240, 0.045, 10), bad ? K.lit(RED, 0.6) : K.mint, 0, 1.62, 0); g.add(tone);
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
    var gc = new T.Color(MINT), rc = new T.Color(RED);
    return { add: G, still: 1.2,
      shots: [[0, 1.62, 0.1, 13.2, 0, 0.17], [-1.85, 1.95, 0, 6.8, 0.1, 0.12], [1.85, 1.95, 0, 6.8, -0.1, 0.12], [0, 0.85, 0.7, 7.4, 0.12, 0.2]],
      tick: function (t) {
        var c = t % 9, r = sm(seg(c, 2.6, 4)) * (1 - sm(seg(c, 7.4, 8.8))), x = lerp(-1.62, 1.72, r), mv = Math.sin(r * PI);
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
    var nd = K.decal(4.0, 0.4, names); nd.rotation.x = -PI / 2; nd.position.set(0, 0.033, 1.2); C.add(nd);
    var ch = [0, 1, 2, 3].map(function (k) {
      var x = (k - 1.5) * 1.0, leds = [], cap = K.group(x - 0.12, 0.1, 0, K.mesh(rbox(0.36, 0.2, 0.52, 0.06, 3), K.alu), K.mesh(rbox(0.365, 0.02, 0.05, 0.01, 1), K.mint, 0, 0.095, 0));
      C.add(K.mesh(rbox(0.07, 0.03, 1.72, 0.015, 1), K.black, x - 0.12, 0.03, 0.02), cap);
      for (i = 0; i < 10; i++) { var m = K.lit(i > 8 ? 0xb9ffd9 : MINT, 0.1), l = K.mesh(rbox(0.14, 0.035, 0.115, 0.02, 1), m, x + 0.27, 0.035, 0.8 - i * 0.172, true); C.add(l); leds.push(m); }
      return { cap: cap, leds: leds };
    });
    /* guideline adherence, on a small round display */
    var A = K.group(2.35, 2.95, -1.35); A.rotation.y = -0.34; G.add(A);
    A.add(K.mesh(lathe([[0, 0.1], [0.92, 0.1], [1.0, 0.06], [1.02, 0], [1.0, -0.12], [0, -0.14]], 72).rotateX(PI / 2), K.graphite), K.mesh(new T.CylinderGeometry(0.06, 0.06, 1.6, 20), K.alu, 0, -1.75, -0.05));
    var gd = K.decal(1.5, 1.5, tex(512, 512, function (x) { x.textAlign = "center"; x.fillStyle = "#f3f6f4"; x.font = K.font(132, 400, "serif"); x.fillText(W.score, 256, 282); x.fillStyle = "#aeb6b2"; x.font = K.font(35, 500); String(W.scoreOf || "").split("\n").forEach(function (l, k) { x.fillText(l, 256, 336 + k * 42); }); })); gd.position.z = 0.104; A.add(gd);
    A.add(K.mesh(new T.TorusGeometry(0.84, 0.035, 10, 80), K.black, 0, 0, 0.1, true));
    var arc = new T.TorusGeometry(0.84, 0.042, 12, 160, PI * 2), arcM = K.mesh(arc, K.lit(MINT, 0.9), 0, 0, 0.105, true), full = arc.index.count; arcM.rotation.z = PI / 2; arcM.scale.x = -1; arcM.material.side = T.DoubleSide; A.add(arcM);
    return { add: G, still: 5.2,
      shots: [[0.3, 1.62, 0, 14, 0, 0.26], [1.6, 1.1, 0.5, 6.8, -0.14, 0.46], [0.5, 1.0, 0.7, 4.7, 0.05, 0.55], [2.3, 2.75, -1.2, 5.4, -0.26, 0.1]],
      tick: function (t) {
        var c = t % 10, out = 1 - sm(seg(c, 9.2, 9.9));
        ch.forEach(function (q, k) {
          var on = settle(seg(c, 0.5 + k * 0.75, 1.7 + k * 0.75)) * out, lv = on * (8.6 + 1.3 * Math.sin(t * (6 + k) + k * 2) * Math.abs(Math.sin(t * 1.7 + k)));
          q.cap.position.z = lerp(0.62, -0.56, on);
          q.leds.forEach(function (m, j) { m.emissiveIntensity = lerp(m.emissiveIntensity, j < lv ? 1.1 : 0.04, 0.35); });
        });
        arc.setDrawRange(0, Math.floor(full * sm(seg(c, 0.6, 4.4)) * out / 3) * 3);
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
    return { add: G, still: 3.05,
      shots: [[0.5, 0.35, 0.4, 13.8, 0, 0.62], [-1.2, 0.5, 0.2, 7, -0.16, 0.72], [-0.7, 0.45, 0.3, 4.4, 0, 0.82], [2.7, 0.65, 1.5, 6, 0.2, 0.42]],
      tick: function (t) {
        var c = t % 9;
        tiles.forEach(function (g) {
          var p = g.userData.p, a = g.userData.at, down = settle(seg(c, a * 5, a * 5 + 1.25)), up = Math.pow(seg(c, 7.7 + a * 0.6, 8.5 + a * 0.9), 2), h = g.userData.stay ? 0 : Math.max(1 - down, up), m = g.userData.mask; /* every other tile stays, so the tray is never empty */
          g.position.set(p[0], p[1] + Math.max(-0.02, h) * 2.3, p[2]); g.rotation.set(h * 0.35, 0, h * 0.5 * (a > 0.28 ? 1 : -1)); g.scale.setScalar(1 - 0.75 * sm(seg(h, 0.45, 1)));
          if (m) { var on = settle(seg(c, 4.1 + (p[0] + 3) * 0.34, 4.7 + (p[0] + 3) * 0.34)); if (t === 3.05) { on = 1; } m.scale.set(1, Math.max(0.001, on), 1); m.visible = on > 0.01; }
        });
        var b = seg(c, 4, 6.1); bar.position.x = lerp(-3.05, 1.55, sm(b)); bar.children[1].visible = b > 0 && b < 1;
        sheets.forEach(function (s, k) { var q = k ? settle(seg(c, 6.4, 7.5)) : 1; s.position.set(0, 1.31 + k * 0.058 + (1 - q) * 1.3, 0); s.rotation.y = k ? 0.05 + (1 - q) * 0.5 : -0.04; s.visible = q > 0.02; s.scale.setScalar(k ? sm(q * 3) || 0.001 : 1); });
      } };
  };

  /* =========================================================================================================================
     the sets of the second half of the home page (and of the inner pages): results, quality layers, tools, roles, degrees and
     certificates. Their words, logos and counts come from js/content.js through K.words.sets (setData in js/main.js), so a new
     role, skill, degree or certificate appears here by itself. A logo that cannot be read (a page opened by double-click) leaves
     its letters.
     ========================================================================================================================= */
  /* words as solid objects: the outline of the text is traced from a canvas, then given depth. h: the height of a capital */
  function solid(text, font, h, depth, mat, K) {
    var px = 200, c = doc.createElement("canvas"), x = c.getContext("2d", { willReadFrequently: true }), st = 2, m, w, H = 300, base = 215, d, nx, ny, next = {}, pt = {}, loops = [], outer = [], holes = [], g = new T.Group(), k = h / (px * 0.73);
    x.font = font.replace(/\d+px/, px + "px");
    m = x.measureText(text); w = Math.ceil(m.width / 2) * 2 + 48; c.width = w; c.height = H;
    x.font = font.replace(/\d+px/, px + "px"); x.fillStyle = "#fff"; x.fillText(text, 24, base);
    d = x.getImageData(0, 0, w, H).data; nx = w / st; ny = H / st;
    function v(i, j) { return i < 0 || j < 0 || i >= nx || j >= ny ? 0 : d[(j * st * w + i * st) * 4 + 3] / 255; }
    function edge(i, j, down) { var id = i + "," + j + (down ? "v" : "h"), a, b, t; if (!pt[id]) { a = v(i, j); b = down ? v(i, j + 1) : v(i + 1, j); t = (0.5 - a) / (b - a || 1); pt[id] = down ? [i * st, (j + t) * st] : [(i + t) * st, j * st]; } return id; }
    var TABLE = { 1: ["LT"], 2: ["TR"], 3: ["LR"], 4: ["RB"], 5: ["LT", "RB"], 6: ["TB"], 7: ["LB"], 8: ["BL"], 9: ["BT"], 10: ["TR", "BL"], 11: ["BR"], 12: ["RL"], 13: ["RT"], 14: ["TL"] }, i, j;
    for (j = 0; j < ny - 1; j++) {
      for (i = 0; i < nx - 1; i++) {
        var q = (v(i, j) > 0.5 ? 1 : 0) + (v(i + 1, j) > 0.5 ? 2 : 0) + (v(i + 1, j + 1) > 0.5 ? 4 : 0) + (v(i, j + 1) > 0.5 ? 8 : 0);
        (TABLE[q] || []).forEach(function (s) { var e = [0, 1].map(function (n) { var z = s.charAt(n); return z === "T" ? edge(i, j, 0) : z === "B" ? edge(i, j + 1, 0) : z === "L" ? edge(i, j, 1) : edge(i + 1, j, 1); }); next[e[0]] = e[1]; });
      }
    }
    /* fewer points where the line is straight */
    function thin(p, eps) {
      if (p.length < 3) { return p; }
      var a = p[0], b = p[p.length - 1], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, best = 0, at = 0, n, e;
      for (n = 1; n < p.length - 1; n++) { e = l < 0.01 ? Math.hypot(p[n][0] - a[0], p[n][1] - a[1]) : Math.abs(dy * (p[n][0] - a[0]) - dx * (p[n][1] - a[1])) / l; if (e > best) { best = e; at = n; } }
      return best > eps ? thin(p.slice(0, at + 1), eps).slice(0, -1).concat(thin(p.slice(at), eps)) : [a, b];
    }
    Object.keys(next).forEach(function (s) {
      if (!next[s]) { return; }
      var p = [], e = s, n; while (next[e]) { p.push(pt[e]); n = next[e]; next[e] = null; e = n; }
      if (p.length < 6) { return; }
      n = p.length >> 1; p = thin(p.slice(0, n + 1), 0.22).slice(0, -1).concat(thin(p.slice(n).concat([p[0]]), 0.22).slice(0, -1));
      loops.push(p.map(function (o) { return new T.Vector2((o[0] - w / 2) * k, (base - o[1]) * k); }));
    });
    loops.forEach(function (p) { (T.ShapeUtils.area(p) > 0 ? outer : holes).push(p); });
    function inside(o, p) { var r = false, a, b; for (a = 0, b = p.length - 1; a < p.length; b = a++) { if ((p[a].y > o.y) !== (p[b].y > o.y) && o.x < (p[b].x - p[a].x) * (o.y - p[a].y) / (p[b].y - p[a].y) + p[a].x) { r = !r; } } return r; }
    outer.forEach(function (p) {
      var s = new T.Shape(p), b = h * 0.035;
      holes.forEach(function (o) { if (inside(o[0], p)) { s.holes.push(new T.Path(o)); } });
      var geo = new T.ExtrudeGeometry(s, { depth: depth, bevelEnabled: true, bevelSize: b * 0.6, bevelThickness: b, bevelSegments: 3, curveSegments: 1 });
      geo.translate(0, 0, -depth / 2);
      g.add(K.mesh(soft(geo, 0.7), mat));
    });
    g.userData.w = w * k;
    return g;
  }
  /* smooth shading across small angles, hard edges at large ones */
  function soft(geo, crease) {
    var p = geo.attributes.position, n = p.count, F = [], at = {}, a = new T.Vector3(), b = new T.Vector3(), c = new T.Vector3(), out = new Float32Array(n * 3), lim = Math.cos(crease), i, id, s;
    function key(q) { return Math.round(p.getX(q) * 2000) + "_" + Math.round(p.getY(q) * 2000) + "_" + Math.round(p.getZ(q) * 2000); }
    for (i = 0; i < n; i += 3) {
      a.fromBufferAttribute(p, i); b.fromBufferAttribute(p, i + 1).sub(a); c.fromBufferAttribute(p, i + 2).sub(a);
      s = new T.Vector3().crossVectors(b, c); s.l = s.length(); if (s.l) { s.divideScalar(s.l); } F.push(s);
      for (id = i; id < i + 3; id++) { (at[key(id)] = at[key(id)] || []).push(s); }
    }
    for (i = 0; i < n; i++) {
      s = F[(i / 3) | 0]; a.set(0, 0, 0);
      at[key(i)].forEach(function (q) { if (q.dot(s) > lim) { a.addScaledVector(q, q.l); } });
      if (a.lengthSq() < 1e-14) { a.copy(s); }
      a.normalize(); out[i * 3] = a.x; out[i * 3 + 1] = a.y; out[i * 3 + 2] = a.z;
    }
    geo.setAttribute("normal", new T.BufferAttribute(out, 3));
    return geo;
  }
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

  /* the results as three tiers of solid numerals */
  S.figures = function (K) {
    var G = new T.Group(), V = K.words.sets.figures.slice(0, 3), mats = [K.phys(0xdfe4ea, 0.4, 0.75, { clearcoat: 0.6, clearcoatRoughness: 0.15 }), K.ivory, K.mint];
    G.rotation.y = -0.3;
    V.forEach(function (t, i) { /* the first stands on top, at the back */
      var r = V.length - 1 - i, y = r * 1.5, o = solid(t, K.font(200, 800, "wide"), 1, 0.62, mats[i], K), k = Math.min(6.7 / o.userData.w, 1.62);
      o.scale.set(k, k, 1); o.position.set(-3.45 + o.userData.w * k / 2, y + 0.02, 1.35 - r * 1.35); G.add(o);
      if (r) { G.add(K.mesh(rbox(7.6, y, 1.35, 0.07, 3), K.graphite, 0, y / 2, 1.35 - r * 1.35)); }
    });
    return { add: G, still: 2, shots: [[0, 2.05, 0, 15.4, 0, 0.2], [-0.2, 1.9, 0.4, 9.6, 0.3, 0.13]], tick: function (t) { G.rotation.y = -0.3 + Math.sin(t * 0.35) * 0.05; } };
  };

  /* how I keep quality high: one labeled item, and the five steps lying over it as plates of glass. mode(1) takes it apart */
  S.layers = function (K) {
    var D = K.words.sets, G = new T.Group(), P = [], open = 0, cols = [0xffd23f, 0x7fe9b4, 0xffa06b, 0x9db8ff, 0xf6f3ea], w = 5.2, d = 3.5;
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
    return { add: G, still: 2, shots: [[0, 1.1, 0, 12.4, 0, 0.42], [0, 2.5, 0, 9.4, 0.1, 0.27]], mode: function (v) { open = v; }, tick: function (t) {
      P.forEach(function (g, i) { var n = P.length - i, o = sm(open * 1.5 - i * 0.1); /* the first step lies on top */
        g.position.set(0, 0.36 + n * lerp(0.27, 0.92, o) + Math.sin(t * 0.9 + i) * 0.02, 0); g.rotation.y = lerp(0, Math.sin(t * 0.5 + i * 1.3) * 0.03, o); });
    } };
  };

  /* the tools and skills as a wall of blocks. pick(i) turns the blocks over to another group of skills */
  S.skills = function (K) {
    var D = K.words.sets, G = new T.Group(), N = 0, tiles = [], cur = D.groupAt || 0, flip = 1, last = 0, cache = {}, i, tg = rbox(1.32, 1.32, 0.62, 0.24, 4);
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
      var c = n > 9 ? 5 : n > 4 ? 3 : 2, rows = Math.ceil(n / c), r = Math.floor(k / c), inRow = r === rows - 1 ? n - r * c : c, s = n > 9 ? 1 : n > 4 ? 1.14 : 1.62, gap = 1.56 * s;
      return [((k % c) - (inRow - 1) / 2) * gap, 0.86 * s + (rows - 1 - r) * gap, s];
    }
    for (i = 0; i < N; i++) {
      var g = new T.Group(), a = K.decal(0.96, 0.96, face(cur, 0) || face(0, 0), true), b = K.decal(0.96, 0.96, face(cur, 0) || face(0, 0), true);
      a.position.z = 0.314; b.position.z = -0.314; b.rotation.x = PI; g.add(K.mesh(tg, K.ivory), a, b);
      g.userData = { a: a, b: b, p: null }; G.add(g); tiles.push(g);
    }
    function show(gi, side) { tiles.forEach(function (q, k) { var t = face(gi, k), m = q.userData[side].material; if (t) { m.map = t; m.needsUpdate = true; } }); }
    show(cur, "a");
    var from = cur, turn = 0;
    G.rotation.y = -0.34;
    return { add: G, still: 2, shots: [[0, 2.35, 0, 15.6, 0, 0.1], [0, 2.4, 0, 9, 0.2, 0.1]],
      pick: function (n) { if (n === cur) { return; } from = cur; cur = n; turn++; show(cur, turn % 2 ? "b" : "a"); flip = 0; },
      tick: function (t) {
        var dt = Math.min(0.06, Math.max(0, t - last)), A = D.groups[from].length, B = D.groups[cur].length; last = t;
        if (flip < 1) { flip = Math.min(1, flip + dt / 1.15); }
        tiles.forEach(function (q, k) {
          var e = sm(seg(flip, k * 0.024, 0.6 + k * 0.024)), p = place(A, Math.min(k, A - 1)), r = place(B, Math.min(k, B - 1)), sa = k < A ? p[2] : 0, sb = k < B ? r[2] : 0, x = lerp(p[0], r[0], e), s = lerp(sa, sb, e);
          q.visible = s > 0.01; q.scale.setScalar(Math.max(0.001, s));
          q.position.set(x, lerp(p[1], r[1], e) + Math.sin(t * 0.8 + k * 0.7) * 0.035, -x * x * 0.035 + Math.sin(e * PI) * 1.1);
          q.rotation.set((turn - 1 + e) * PI * (turn ? 1 : 0), 0, 0); q.rotation.order = "YXZ"; q.rotation.y = -x * 0.06;
        });
      } };
  };

  /* the roles as a staircase: the oldest at the bottom, the current one on top */
  S.career = function (K) {
    var G = new T.Group(), R = K.words.sets.roles, n = R.length, w = Math.min(1.6, 8.6 / n), tall = 3 / n, flags = [];
    G.rotation.y = -0.36;
    R.forEach(function (r, i) {
      var h = 0.5 + i * tall, x = (i - (n - 1) / 2) * w, m = r.now ? K.mint : K.graphite, yr = K.decal(w * 0.8, w * 0.3, tex(320, 120, function (c) { c.font = K.font(82, 700, "wide"); c.fillStyle = r.now ? INK : "#f4f2ea"; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText(r.year, 160, 64); }));
      G.add(K.mesh(rbox(w - 0.05, h, 2.5, 0.08, 3), m, x, h / 2, 0)); yr.position.set(x, h - 0.27, 1.252); G.add(yr);
      var s = K.group(x, h, 0.35), im = pic(K, r.src), lg = K.decal(w * 0.78, w * 0.56, tex(420, 300, function (c) { if (im) { fit(c, im, 20, 20, 380, 260); } else { c.fillStyle = "#14181d"; c.font = K.font(110, 700); c.textAlign = "center"; c.textBaseline = "middle"; c.fillText(r.text, 210, 156); } }), true);
      s.add(K.mesh(rbox(w * 0.9, w * 0.68, 0.2, 0.08, 4), K.ivory, 0, w * 0.34, 0)); lg.position.set(0, w * 0.34, 0.103); s.add(lg); s.rotation.x = -0.05; G.add(s);
      if (r.now) { var f = K.tag(r.now, K.mint, INK, 0.44); f.position.set(x, h + w * 0.68 + 0.5, 0.35); G.add(f); flags.push(f); }
    });
    return { add: G, still: 2, shots: [[0, 2.3, 0, 16, 0, 0.2], [1.6, 2.4, 0, 8, 0.2, 0.16]], tick: function (t) { flags.forEach(function (f) { f.rotation.y = Math.sin(t * 1.1) * 0.22; }); } };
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
    return { add: G, still: 2, shots: [[0, 1.85, 0.2, 15.2, 0, 0.24], [-0.2, 1.75, 0.6, 9.2, 0.42, 0.3]], tick: function (t) { ts.rotation.z = Math.sin(t * 1.3) * 0.09; cap.rotation.y = 0.2 + Math.sin(t * 0.4) * 0.05; } };
  };

  /* the certificates on a slowly turning ring */
  S.certs = function (K) {
    var G = new T.Group(), R = new T.Group(), L = K.words.sets.certs, n = L.length, w = 2.5, h = 1.78, rad = Math.max(2.6, n * (w + 0.12) / (PI * 2)), k = Math.min(1, 4 / rad);
    L.forEach(function (c, i) {
      var a = i / n * PI * 2, g = K.group(Math.sin(a) * rad, 0.42 + h / 2, Math.cos(a) * rad), t = tex(750, 534, function (x, W, H) {
        var q = 50; x.fillStyle = "#f8f5ec"; rr(x, 0, 0, W, H, 26); x.fill(); x.strokeStyle = "#d8b45a"; x.lineWidth = 5; rr(x, 22, 22, W - 44, H - 44, 14); x.stroke();
        c.src.forEach(function (s) { var im = pic(K, s); if (im) { fit(x, im, q, 48, 84, 84); q += 104; } });
        x.fillStyle = "#14181d"; x.font = K.font(56, 700); lines(x, c.title, W - 104, 4).forEach(function (l, j) { x.fillText(l, 50, 208 + j * 63); });
        x.fillStyle = "#5b6068"; x.font = K.font(33, 500); x.fillText(c.by, 50, H - 52);
      });
      [0, 1].forEach(function (s) { var d = K.decal(w - 0.06, h - 0.06, t, true); d.position.z = s ? -0.053 : 0.053; d.rotation.y = s ? PI : 0; g.add(d); });
      g.add(K.mesh(rbox(w, h, 0.1, 0.045, 3), K.ivory)); g.rotation.y = a; R.add(g);
    });
    G.add(K.mesh(lathe([[0, 0], [rad + 0.5, 0], [rad + 0.62, 0.08], [rad + 0.62, 0.24], [rad + 0.5, 0.32], [0, 0.32]], 96), K.graphite), K.mesh(new T.TorusGeometry(rad + 0.56, 0.035, 10, 120).rotateX(PI / 2), K.mint, 0, 0.3, 0), R);
    G.scale.setScalar(k);
    return { add: G, still: 1.2, shots: [[0, 1.1, 0, 16.6, 0, 0.27], [0, 1.2, 0, 9, 0, 0.2]], tick: function (t) { R.rotation.y = -t * 0.13; } };
  };

  /* =========================================================================================================================
     the renderer and the places that show the scenes
     ========================================================================================================================= */
  /* a set, built with its own signal colour */
  var S_SHOTS = {};
  function build(kind, K) {
    var Q = Object.create(K), d;
    MINT = SIG[kind];
    Q.mint = K.phys(MINT, 0.32, 0, { clearcoat: 0.8, clearcoatRoughness: 0.2, emissive: MINT, emissiveIntensity: 0.12 });
    d = S[kind](Q);
    S_SHOTS[kind] = d.shots;
    return d;
  }
  function create(o) {
    T = window.SanjidLanyard && window.SanjidLanyard.THREE;
    if (!T) { throw new Error("three.js missing"); }
    var gl = doc.createElement("canvas"), renderer = new T.WebGLRenderer({ canvas: gl, antialias: true, alpha: false, powerPreference: "high-performance" });
    var K = null, env = null, sets = {}, views = [], th = o.theme === "light" ? "light" : "dark", dead = false, raf = 0, last = 0, clock = 0, cost = 0, dprMax = 2, rooms = null, half = false, tickN = 0;
    var cam = new T.PerspectiveCamera(24, 16 / 9, 0.5, 70), look = new T.Vector3(), bufW = 0, bufH = 0;
    renderer.setPixelRatio(1);
    /* the full size at once: growing the canvas later, while shaders compile, stops the page for half a second */
    bufW = (window.devicePixelRatio || 1) > 1.25 ? 1760 : 1280; bufH = (window.devicePixelRatio || 1) > 1.25 ? 1240 : 720;
    renderer.setSize(bufW, bufH, false);
    renderer.outputColorSpace = T.SRGBColorSpace;
    renderer.toneMapping = T.NeutralToneMapping;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = T.PCFSoftShadowMap;
    env = studioEnv(renderer);
    K = kit(o);
    gl.addEventListener("webglcontextlost", function (e) { e.preventDefault(); if (!dead) { destroy(); if (o.fail) { o.fail(); } } });

    function set(kind) {
      if (sets[kind]) { return sets[kind]; }
      var s = new T.Scene(), d = build(kind, K), key = new T.SpotLight(0xfffaf2, 1, 0, 0.5, 0.95, 2), rim = new T.DirectionalLight(0xcfe4ff, 1), tint = new T.PointLight(TINT[kind], 1, 16, 2), hemi = new T.HemisphereLight(0xffffff, 0x3a4038, 1), floor;
      key.position.set(-6.8, 10.2, 4.6); key.target.position.set(0.2, 0.4, 0); key.castShadow = true; key.shadow.mapSize.set(2048, 2048); key.shadow.camera.near = 5; key.shadow.camera.far = 24; key.shadow.bias = -0.0004; key.shadow.normalBias = 0.02; key.shadow.radius = 5;
      rim.position.set(5, 5, -8); tint.position.set(1.6, 3.4, -4.6);
      floor = new T.Mesh(new T.CircleGeometry(45, 64), new T.ShadowMaterial()); floor.rotation.x = -PI / 2; floor.receiveShadow = true;
      s.add(key, key.target, rim, tint, hemi, floor, d.add);
      s.environment = env.texture; s.background = new T.Color(); s.fog = new T.Fog(0, 14, 27);
      sets[kind] = { s: s, d: d, key: key, rim: rim, tint: tint, kind: kind, hemi: hemi, floor: floor, th: "" };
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
      q.th = th; rooms = rooms || roomsNow(); var bg = new T.Color(rooms[ROOM[q.kind] || q.kind]);
      q.s.background.copy(bg); q.s.fog.color.copy(bg); q.floor.material.color.copy(bg).multiplyScalar(0.12); q.floor.material.opacity = th === "light" ? 0.34 : 0.62; /* the floor only catches the shadow, so the set stands in the colour of the page */ q.s.environmentIntensity = c.env;
      q.key.intensity = c.key; q.rim.intensity = c.rim; q.tint.intensity = c.tint; q.hemi.intensity = c.hemi;
    }
    function aim(shot, asp, yaw, pitch, zoom, w, h) {
      /* a page header (hd): the object stands on the right, or in the upper part of a tall screen */
      var hd = shot.hd, tall = asp < 0.95, a = shot[4] + yaw, b = Math.max(0.04, Math.min(1.2, shot[5] + pitch)), r = shot[3] * (hd ? Math.max((tall ? 8.8 : 15) / (0.425 * asp), 19) / 13.8 : Math.max(1, 1.7 / asp)) * (zoom || 1);
      look.set(shot[0], shot[1], shot[2]);
      cam.position.set(look.x + Math.sin(a) * Math.cos(b) * r, look.y + Math.sin(b) * r, look.z + Math.cos(a) * Math.cos(b) * r);
      cam.lookAt(look);
      if (hd) { cam.setViewOffset(w, h, tall ? 0 : -0.2 * w, tall ? 0.16 * h : -0.02 * h, w, h); } else if (cam.view && cam.view.enabled) { cam.clearViewOffset(); }
      if (cam.aspect !== asp) { cam.aspect = asp; cam.updateProjectionMatrix(); }
    }
    /* draws into the lower left of the shared canvas (which only ever grows) and copies that part out */
    function draw(kind, shot, w, h, t, yaw, pitch, zoom, out) {
      var q = set(kind);
      dress(q);
      if (w > bufW || h > bufH) { bufW = Math.max(w, bufW); bufH = Math.max(h, bufH); renderer.setSize(bufW, bufH, false); }
      q.d.tick(t);
      aim(shot === "head" ? HEAD[kind] : q.d.shots[shot] || q.d.shots[0], w / h, yaw, pitch, zoom, w, h);
      q.s.fog.near = cam.position.length() + 1.5; q.s.fog.far = q.s.fog.near + 13;
      renderer.setViewport(0, 0, w, h); renderer.setScissor(0, 0, w, h); renderer.setScissorTest(true);
      renderer.render(q.s, cam);
      out.drawImage(gl, 0, bufH - h, w, h, 0, 0, w, h);
    }

    /* a still picture of a scene (shot 0) or of one of its close-ups (1 to 3), as a canvas */
    function snap(kind, shot, w, h) {
      if (dead || !S[kind]) { return null; }
      var c = doc.createElement("canvas"); c.width = w; c.height = h;
      draw(kind, shot || 0, w, h, set(kind).d.still, 0, 0, 1, c.getContext("2d"));
      return c;
    }

    /* a living view. drag: turn it by hand (the case study); otherwise it leans towards the pointer */
    function attach(host, kind, opt) {
      if (dead || !S[kind]) { return; }
      var c = doc.createElement("canvas"), v = { host: host, c: c, x: c.getContext("2d", { alpha: false }), kind: kind, seen: false, hot: false, yaw: 0, pitch: 0, ty: 0, tp: 0, w: 0, h: 0, t: -1, drawn: false, grab: null, shot: opt && opt.head ? "head" : 0, still: !!(opt && opt.still) };
      c.className = "s3"; c.setAttribute("aria-hidden", "true");
      host.appendChild(c);
      v.io = new IntersectionObserver(function (en) { v.seen = en[en.length - 1].isIntersecting; go(); }, { rootMargin: "80px" });
      v.io.observe(host);
      v.ro = new ResizeObserver(function () { v.w = 0; v.drawn = false; go(); }); v.ro.observe(host);
      var zone = (opt && opt.zone) || host;
      zone.addEventListener("pointermove", function (e) {
        var r = host.getBoundingClientRect(), px, py;
        if (v.grab) { v.ty = Math.max(-0.95, Math.min(0.95, v.grab.y - (e.clientX - v.grab.x) / r.width * 2.2)); if (e.pointerType === "mouse") { v.tp = Math.max(-0.2, Math.min(0.5, v.grab.p + (e.clientY - v.grab.yy) / r.height * 0.9)); } v.drawn = false; go(); return; }
        if (e.pointerType !== "mouse" || v.still || (opt && opt.drag && v.turned)) { return; }
        px = c01((e.clientX - r.left) / r.width) - 0.5; py = c01((e.clientY - r.top) / r.height) - 0.5;
        v.ty = -px * 0.42; v.tp = py * 0.16; v.hot = true; go();
      });
      zone.addEventListener("pointerleave", function () { v.hot = false; if (!v.grab && !v.turned) { v.ty = v.tp = 0; } });
      if (opt && opt.drag) {
        c.classList.add("s3--drag");
        c.addEventListener("pointerdown", function (e) { if (e.pointerType === "mouse" && e.button) { return; } v.grab = { x: e.clientX, yy: e.clientY, y: v.ty, p: v.tp }; v.turned = true; v.hot = true; c.classList.add("is-grab"); try { c.setPointerCapture(e.pointerId); } catch (er) {} if (opt.onDrag) { opt.onDrag(); } });
        ["pointerup", "pointercancel"].forEach(function (n) { c.addEventListener(n, function () { v.grab = null; c.classList.remove("is-grab"); }); });
      }
      views.push(v);
      ready(kind);
      go();
    }
    function paint(v, dt) {
      var r = v.host, d = Math.min(window.devicePixelRatio || 1, dprMax), k;
      if (!v.w) { v.w = Math.round(r.clientWidth * d); v.h = Math.round(r.clientHeight * d); if (v.w < 2 || v.h < 2) { v.w = 0; return; } v.c.width = v.w; v.c.height = v.h; }
      k = v.still ? 1 : 1 - Math.exp(-dt * 7);
      v.yaw += (v.ty - v.yaw) * k; v.pitch += (v.tp - v.pitch) * k;
      if (v.t < 0) { v.t = sets[v.kind].d.still; } else if (!v.still) { v.t += dt; }
      draw(v.kind, v.shot, v.w, v.h, v.t, v.yaw + (v.still ? 0 : 0.05 * Math.sin(v.t * 0.35)), v.pitch, 1, v.x);
      if (!v.drawn) { v.drawn = true; if (!v.c.classList.contains("is-on")) { v.c.classList.add("is-on"); } }
    }
    function frame(now) {
      raf = 0;
      if (dead) { return; }
      var dt = last ? Math.min(0.1, (now - last) / 1000) : 1 / 60, list = views.filter(function (v) { return v.seen && sets[v.kind] && sets[v.kind].ready && (!v.still || !v.drawn); }), t0, ms;
      if (!list.length || doc.hidden) { last = 0; return; }
      /* 30 frames a second is enough for calm motion; the one under the pointer gets every frame */
      tickN++;
      clock += dt; last = now;
      t0 = performance.now();
      list.forEach(function (v) {
        v.acc = (v.acc || 0) + dt;
        if (v.drawn && !v.hot && !v.grab && (v.acc < (half ? 0.062 : 0.03))) { return; }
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
    function theme(t) { rooms = null; th = t === "light" ? "light" : "dark"; views.forEach(function (v) { v.drawn = false; if (v.w && v.seen && v.t >= 0) { paint(v, 0); } }); go(); }
    function destroy() {
      if (dead) { return; }
      dead = true;
      cancelAnimationFrame(raf);
      doc.removeEventListener("visibilitychange", vis);
      views.forEach(function (v) { v.io.disconnect(); v.ro.disconnect(); if (v.c.parentNode) { v.c.parentNode.removeChild(v.c); } });
      views = [];
      Object.keys(sets).forEach(function (k) { sets[k].s.traverse(function (e) { if (e.geometry) { e.geometry.dispose(); } if (e.material) { e.material.dispose(); } }); });
      made.forEach(function (t) { t.dispose(); }); made = [];
      env.dispose(); renderer.dispose();
    }
    return { attach: attach, ready: ready, snap: snap, theme: theme, sweep: sweep, destroy: destroy };
  }
  /* =========================================================================================================================
     the home page film: every set stands on one studio floor, with the portrait behind them. One camera flies from set to set as
     the page scrolls (js/film.js says where it is); the sets that are not on camera wait under the floor and come up on lifts.
     keys: a list of { kind, shot, side } - kind "" is the whole studio; side: 1 the object stands right, -1 left, 0 in the middle
     ========================================================================================================================= */
  var PLACE = { video: [-14.6, 5], noise: [-9.4, -2.8], transcript: [-5.2, 6.2], voice: [7, 6], dataset: [15, 3.4], context: [24, 5],
    figures: [6, 34], layers: [-22, 60], skills: [-10, 54], career: [2, 60], degrees: [14, 54], certs: [26, 60] };
  var CAST = { video: 1, noise: 1, transcript: 1, voice: 1, dataset: 1 }; /* the sets that stand in the opening shot */
  function world(o) {
    T = window.SanjidLanyard && window.SanjidLanyard.THREE;
    if (!T) { throw new Error("three.js missing"); }
    var gl = doc.createElement("canvas"), renderer = new T.WebGLRenderer({ canvas: gl, antialias: true, alpha: false, powerPreference: "high-performance" });
    var W = 0, H = 0, dpr = Math.min(window.devicePixelRatio || 1, 1.75), dead = false, th = "", cam = new T.PerspectiveCamera(24, 1.6, 0.5, 260), look = new T.Vector3(), foc = new T.Vector3();
    renderer.outputColorSpace = T.SRGBColorSpace; renderer.toneMapping = T.NeutralToneMapping; renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFSoftShadowMap;
    var env = studioEnv(renderer), K = kit(o), s = new T.Scene(), sets = {}, room = {}, tint = {}, fl = {}, cA = new T.Color();
    var key = new T.SpotLight(0xfffdfa, 1, 0, 0.52, 0.95, 2), rim = new T.DirectionalLight(0xe6eeff, 1), glow = new T.PointLight(0xffffff, 1, 16, 2), hemi = new T.HemisphereLight(0xffffff, 0x5a5f66, 1);
    key.castShadow = true; key.shadow.mapSize.set(2048, 2048); key.shadow.bias = -0.0004; key.shadow.normalBias = 0.03; key.shadow.radius = 5; rim.position.set(5, 5, -8);
    var floor = new T.Mesh(new T.CircleGeometry(190, 80), new T.MeshStandardMaterial({ roughness: 0.92, metalness: 0, envMapIntensity: 0.25 })); floor.rotation.x = -PI / 2; floor.receiveShadow = true;
    s.add(key, key.target, rim, glow, hemi, floor); s.environment = env.texture; s.background = new T.Color(); s.fog = new T.Fog(0, 14, 27);
    gl.addEventListener("webglcontextlost", function (e) { e.preventDefault(); if (!dead) { destroy(); if (o.fail) { o.fail(); } } });

    /* the portrait: a tall slab, its subject labeled the way the work labels things */
    var man = new T.Group();
    (function () {
      var w = 7.4, h = 9.4, im = o.photo, t = tex(1110, 1410, function (x, a, b) { var k = Math.max(a / im.width, b / im.height), iw = im.width * k, ih = im.height * k; x.fillStyle = "#000"; rr(x, 0, 0, a, b, 42); x.clip(); x.drawImage(im, (a - iw) / 2, 0, iw, ih); });
      var p = K.decal(w - 0.24, h - 0.24, t, true); p.material.roughness = 0.42; p.material.envMapIntensity = 0.35; p.position.set(0, h / 2, 0.262);
      man.add(K.mesh(rbox(w, h, 0.5, 0.22, 4), K.black, 0, h / 2, 0), p);
      MINT = SIG.portrait;
      var m = K.lit(MINT, 0.75), b = K.bbox(3.5, 4.5, 0.9, m, 0.1), l = K.tag(o.tag, K.phys(MINT, 0.32, 0, { clearcoat: 0.8, emissive: MINT, emissiveIntensity: 0.18 }), INK, 0.8);
      b.position.set(0, 5.95, 0.55); l.position.set(-1.75 + l.userData.w / 2, 8.62, 1.02); man.add(b, l);
      man.position.set(0, 0, -7.5); s.add(man);
    })();
    var lift = { man: 1 }; /* 1: up on the floor; 0: under it */

    function colours() {
      var c = THEMES[th];
      Object.keys(SIG).forEach(function (k) { if (k !== "portrait") { room[k] = new T.Color(o.rooms[ROOM[k] || k]); } });
      room[""] = new T.Color(o.rooms.studio);
      Object.keys(room).forEach(function (k) { fl[k] = room[k].clone(); fl[k].multiplyScalar(FLOOR[th]); tint[k] = new T.Color(k ? TINT[k] : 0xffffff); });
      s.environmentIntensity = c.env; rim.intensity = c.rim; hemi.intensity = c.hemi * 1.25;
    }
    function theme(t, rooms) { th = t === "light" ? "light" : "dark"; o.rooms = rooms; colours(); }
    theme(o.theme, o.rooms);

    /* sets arrive one after another, each prepared while the page is quiet */
    var chain = Promise.resolve();
    function idle() { return new Promise(function (ok) { if (window.requestIdleCallback) { window.requestIdleCallback(ok, { timeout: 250 }); } else { setTimeout(ok, 20); } }); }
    function warm(g) { /* compiled and uploaded before it is ever on screen */
      var maps = [];
      g.traverse(function (e) { e.frustumCulled = e.frustumCulled !== false; if (e.material && e.material.map && maps.indexOf(e.material.map) < 0) { maps.push(e.material.map); } });
      return renderer.compileAsync(g, cam, s).then(function () { return maps.reduce(function (p, m) { return p.then(idle).then(function () { if (!dead) { renderer.initTexture(m); } }); }, Promise.resolve()); });
    }
    function add(kind) {
      chain = chain.then(idle).then(function () {
        if (dead) { return; }
        var d = build(kind, K), g = new T.Group();
        g.add(d.add); g.position.set(PLACE[kind][0], -9, PLACE[kind][1]);
        d.tick(d.still);
        return warm(g).then(idle).then(function () { if (dead) { return; } g.visible = false; s.add(g); sets[kind] = { d: d, g: g, t: d.still, born: -1 }; if (d.pick && picks[kind] !== undefined) { d.pick(picks[kind]); } });
      });
      return chain;
    }
    var picks = {};
    function pick(kind, n) { picks[kind] = n; if (sets[kind] && sets[kind].d.pick) { sets[kind].d.pick(n); } }
    function size(w, h) { if (w === W && h === H) { return; } W = w; H = h; renderer.setPixelRatio(dpr); renderer.setSize(w, h, false); }
    function lower() { if (dpr > 0.8) { dpr = dpr > 1.3 ? 1.25 : dpr > 1 ? 1 : 0.8; W = 0; } else { return false; } return true; }

    /* where the camera stands for a key: worked out for the shape of the window */
    function pose(k) {
      var asp = W / H, tall = asp < 0.95, set = k.kind && PLACE[k.kind], w2 = 0.425 * asp, sh, f, d = S_SHOTS[k.kind];
      if (!set) {
        f = k.shot === "top";
        return { x: 0, y: f ? 0 : 3.1, z: f ? 1.5 : 0, r: (tall ? (f ? 21 : 15.5) : (f ? 47 : 37) * Math.min(1.35, Math.max(1, asp / 1.62))) / w2, a: f ? 0.16 : 0, b: f ? 0.72 : 0.13, ox: 0, oy: f ? (tall ? -0.16 : -0.15) : tall ? 0.19 : 0.135, sc: 3.3, fx: 0, fz: 1 };
      }
      sh = (d && (d[k.shot] || d[0])) || [0, 1.3, 0, 14, 0, 0.3];
      f = Math.max((tall ? 8.6 : 14.4) / w2, 20) / 13.8;
      return { x: set[0] + sh[0] + (k.shot && !tall && k.kind === "dataset" ? 1.9 : 0), y: sh[1], z: set[1] + sh[2], r: sh[3] * f * (k.shot ? (tall ? (k.kind === "context" ? 1.55 : 1.15) : k.kind === "dataset" ? 2.5 : k.kind === "noise" ? 1.95 : 1.62) : 1), a: sh[4] + (k.shot ? 0 : -0.1 * k.side), b: sh[5], ox: tall ? 0 : (k.shot ? 0.23 : 0.215) * k.side, oy: tall ? (k.shot && k.kind === "context" ? 0.255 : 0.2) : 0.01, sc: 1, fx: set[0], fz: set[1] };
    }
    function upOf(k, kind) { return !k.kind ? CAST[kind] || 0 : k.kind === kind ? 1 : 0; }
    function modeOf(k, other, kind) { return k.kind === kind ? +k.shot : other.kind === kind ? +other.shot : 0; }

    /* draws the moment e (0 to 1) of the way from key a to key b; dt in seconds, 0 for a still */
    function draw(a, b, e, dt, px, py) {
      if (dead || !W) { return; }
      var A = pose(a), B = pose(b), P = {}, k, c = THEMES[th], hop = a.kind !== b.kind ? 4 * e * (1 - e) : 0, ca, cb, up, y, q;
      for (k in A) { P[k] = lerp(A[k], B[k], e); }
      P.r += hop * (a.kind && b.kind ? 9 : 4); P.b += hop * 0.12;
      ca = a.kind; cb = b.kind;
      s.background.copy(room[ca]).lerp(room[cb], e); s.fog.color.copy(s.background); floor.material.color.copy(fl[ca]).lerp(fl[cb], e); glow.color.copy(tint[ca]).lerp(tint[cb], e);
      foc.set(P.fx, 0, P.fz);
      key.position.set(P.fx - 6.8 * P.sc, 10.2 * P.sc, P.fz + 4.6 * P.sc); key.target.position.set(P.fx, 0.4, P.fz); key.intensity = c.key * P.sc * P.sc * (1 - 0.35 * hop);
      key.shadow.camera.near = 4.5 * P.sc; key.shadow.camera.far = 30 * P.sc; key.shadow.camera.updateProjectionMatrix();
      glow.position.set(P.fx + 1.6 * P.sc, 3.4 * P.sc, P.fz - 4.6 * P.sc); glow.distance = 16 * P.sc; glow.intensity = c.tint * P.sc * P.sc;
      Object.keys(sets).forEach(function (n) {
        q = sets[n]; if (q.born < 0 && !dt) { q.born = 1; } if (dt) { q.born = Math.min(1, Math.max(0, q.born) + dt / 1.2); }
        up = sm(lerp(upOf(a, n), upOf(b, n), e)) * (q.born < 1 ? settle(q.born) : 1); y = -7.5 * (1 - up);
        q.g.visible = up > 0.02; q.g.position.y = y;
        if (q.d.mode) { q.d.mode(lerp(modeOf(a, b, n), modeOf(b, a, n), e)); }
        if (q.g.visible) { q.t += dt; q.d.tick(dt || q.t > q.d.still ? q.t : q.d.still); }
      });
      up = sm(lerp(a.kind || a.shot === "top" ? 0 : 1, b.kind || b.shot === "top" ? 0 : 1, e)); man.visible = up > 0.02; man.position.y = -10.4 * (1 - up); lift.man = up;
      P.a += px * -0.1; P.b = Math.max(0.05, P.b + py * 0.05);
      look.set(P.x, P.y, P.z);
      cam.position.set(P.x + Math.sin(P.a) * Math.cos(P.b) * P.r, P.y + Math.sin(P.b) * P.r, P.z + Math.cos(P.a) * Math.cos(P.b) * P.r);
      cam.aspect = W / H; cam.setViewOffset(W, H, -P.ox * W, P.oy * H, W, H); cam.lookAt(look);
      s.fog.near = P.r + 8 * P.sc; s.fog.far = s.fog.near + 17 * P.sc;
      renderer.render(s, cam);
    }
    function destroy() {
      if (dead) { return; }
      dead = true;
      s.traverse(function (e) { if (e.geometry) { e.geometry.dispose(); } if (e.material) { e.material.dispose(); } });
      env.dispose(); renderer.dispose();
      if (gl.parentNode) { gl.parentNode.removeChild(gl); }
    }
    return { canvas: gl, warm: function () { return warm(s); }, add: add, size: size, theme: theme, draw: draw, pick: pick, lower: lower, destroy: destroy };
  }
  window.SanjidScenes = { create: create, world: world, rooms: roomsNow, has: function (k) { return !!S[k]; }, kinds: Object.keys(S) };
})();
