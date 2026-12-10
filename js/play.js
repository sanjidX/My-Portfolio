/* The data playground, just before Contact: the headline painted on a lit graphite wall, and in front of it a heap of glossy data
   points, each printed with a video, audio, text or image icon. The visitor can push them, pick one up to label it, and throw it.
   Words, labels and counts: play in js/content.js. The icons and colours are the site's own.
   One WebGL fragment shader draws everything, with soft shadows, occlusion and bounced light worked out from the spheres themselves.
   Without WebGL the same simulation is drawn flat on a 2D canvas. With reduced motion the heap appears already settled. */
(function () {
  "use strict";
  var doc = document, C = window.PORTFOLIO || {}, P = C.play, IC = window.PF_IC, host = doc.getElementById("play");
  if (!host) { return; }
  if (!P || !IC || !P.settings || !P.settings.enabled) { host.parentNode.removeChild(host); return; }

  var TYPES = ["video", "audio", "text", "image"], TAU = Math.PI * 2, SLOTS = 36;
  var GRAVITY = 2.6, KEEP = 0.9985, TOP_SPEED = 6, PASSES = 7, BALL = 0.07;
  var SERIF = '"Instrument Serif", "Iowan Old Style", Georgia, serif';
  var still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function fill(t, o) { return String(t || "").replace(/\{(\w+)\}/g, function (m, k) { return o[k] === undefined ? m : o[k]; }); }
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function mix(a, b, t) { return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; }
  function rgb(c, a) { return "rgba(" + c.map(function (v) { return Math.round(v * 255); }).join(",") + "," + (a === undefined ? 1 : a) + ")"; }
  function linear(c) { return c.map(function (v) { return Math.pow(v, 2.2); }); }
  function shuffle(a) { var i, j, t; for (i = a.length - 1; i > 0; i--) { j = Math.floor(Math.random() * (i + 1)); t = a[i]; a[i] = a[j]; a[j] = t; } return a; }

  /* ---------- the section ---------- */
  var eb = /^(\d+)\s*·\s*(.+)$/.exec(P.eyebrow || "");
  host.className = "pl";
  host.innerHTML = '<h2 class="sr">' + esc(P.heading) + '</h2><p class="sr">' + esc(P.describe) + '</p><div class="pl-stage"><canvas class="pl-cv" aria-hidden="true"></canvas>' +
    '<div class="pl-box" aria-hidden="true"><i class="bb"></i><span class="pl-tag"></span></div>' +
    '<p class="shead-k k pl-k">' + (eb ? "<b>" + esc(eb[1]) + '</b><span class="sr"> · </span><span>' + esc(eb[2]) + "</span>" : esc(P.eyebrow || "")) + "</p>" +
    '<p class="pl-help">' + esc(P.help) + "</p>" +
    '<p class="pl-count" role="status"><span class="pl-n" aria-hidden="true"></span><span class="sr pl-say"></span></p>' +
    '<button class="btn btn--pri pl-drop" type="button">' + esc(P.button) + '<span class="arr" aria-hidden="true">↓</span></button></div>';
  function $(s) { return host.querySelector(s); }
  var stage = $(".pl-stage"), canvas = $(".pl-cv"), box = $(".pl-box"), tag = $(".pl-tag"), shown = $(".pl-n"), said = $(".pl-say"), button = $(".pl-drop");

  /* ---------- the site's colours and icons, read once ---------- */
  var probe = stage.appendChild(doc.createElement("i"));
  function colour(name) { probe.style.color = "var(" + name + ")"; return window.getComputedStyle(probe).color.match(/[\d.]+/g).slice(0, 3).map(function (n) { return n / 255; }); }
  var BG = colour("--bg"), PAPER = colour("--tx"), SF2 = colour("--sf2"), DATA = TYPES.map(function (t) { return colour("--fl-" + t); });
  stage.removeChild(probe);
  var WALL = mix(SF2, PAPER, 0.035), INK = mix(SF2, PAPER, 0.16); /* a lit graphite wall, and a graphite ink that still reads on it */

  /* the site's 24px line icons as canvas paths */
  function iconPath(markup) {
    var svg = new DOMParser().parseFromString('<svg xmlns="http://www.w3.org/2000/svg">' + markup + "</svg>", "image/svg+xml").documentElement, path = new Path2D();
    [].forEach.call(svg.children, function (el) {
      function n(a) { return +el.getAttribute(a) || 0; }
      var q = new Path2D(el.nodeName === "path" ? el.getAttribute("d") : undefined), x, y, w, h, r;
      if (el.nodeName === "circle") { q.arc(n("cx"), n("cy"), n("r"), 0, TAU); }
      if (el.nodeName === "rect") {
        x = n("x"); y = n("y"); w = n("width"); h = n("height"); r = n("rx");
        q.moveTo(x + r, y); q.arcTo(x + w, y, x + w, y + h, r); q.arcTo(x + w, y + h, x, y + h, r); q.arcTo(x, y + h, x, y, r); q.arcTo(x, y, x + w, y, r); q.closePath();
      }
      path.addPath(q);
    });
    return path;
  }
  var ICONS = TYPES.map(function (t) { return iconPath(IC[t]); });
  /* the four icons side by side, white on black, for the shader */
  function iconAtlas() {
    var c = doc.createElement("canvas"), x;
    c.width = 512;
    c.height = 128;
    x = c.getContext("2d");
    x.fillStyle = "#000";
    x.fillRect(0, 0, 512, 128);
    x.strokeStyle = "#fff";
    x.lineCap = x.lineJoin = "round";
    x.lineWidth = 1.9;
    ICONS.forEach(function (path, i) { x.save(); x.translate(i * 128 + 64, 64); x.scale(4.7, 4.7); x.translate(-12, -12); x.stroke(path); x.restore(); });
    return c;
  }

  /* ---------- the spheres. The world is one unit tall, y upwards ---------- */
  var spheres = [], held = null, phone = null, W = 0, H = 0, aspect = 1.6, floor = 0.1, calm = 0;
  /* how many of each kind: in proportion to the projects' data fields, at least four of each */
  function kinds(n) {
    var weight = [0, 0, 0, 0], total = 0, out, sum;
    (((C.work || {}).categories) || []).forEach(function (f) {
      (f.items || []).forEach(function (x) { (x.data || []).forEach(function (d) { var k = TYPES.indexOf(d); if (k >= 0) { weight[k]++; total++; } }); });
    });
    out = weight.map(function (w) { return Math.max(4, Math.round(total ? n * w / total : n / 4)); });
    sum = function () { return out[0] + out[1] + out[2] + out[3]; };
    while (sum() > n) { out[out.indexOf(Math.max.apply(null, out))]--; }
    while (sum() < n) { out[weight.indexOf(Math.max.apply(null, weight))]++; }
    return out;
  }
  function makeSpheres() {
    var n = clamp(Math.round(P.settings[phone ? "phone" : "desktop"] || (phone ? 22 : 36)), 16, SLOTS), list = [], used = [0, 0, 0, 0];
    kinds(n).forEach(function (k, t) { for (var i = 0; i < k; i++) { list.push(t); } });
    spheres = shuffle(list).map(function (t, i) {
      var names = (P.labels || {})[TYPES[t]] || [""];
      /* eleven from large to middling, the rest small */
      var radius = i < 11 ? 0.128 - i * 0.007 : 0.036 + 0.022 * ((i * 0.618034) % 1);
      return { type: t, label: names[used[t]++ % names.length], raw: Math.random() < 0.58 ? 0 : 1, base: radius * (phone ? 0.75 : 1), r: 0, iw: 1,
        x: 0, y: 2, x0: 0, y0: 0, vx: 0, vy: 0, spin: 0, w: 0, labeled: false, fade: 0, touch: false, ground: false };
    });
    size();
  }
  /* the heap has to stay under the headline: where the stage is narrow, every sphere shrinks just enough */
  function size() {
    var area = spheres.reduce(function (a, s) { return a + Math.PI * s.base * s.base; }, 0);
    var room = ((phone ? 0.43 : 0.4) - floor) * aspect * 0.64;
    var k = Math.min(1, Math.sqrt(Math.max(0, room) / area));
    spheres.forEach(function (s) { s.r = s.base * k; s.iw = 1 / Math.pow(s.r, 1.5); }); /* iw: 1 / mass */
  }

  /* ---------- physics. Every sphere rests against the wall, so circles that don't overlap are spheres that don't: flat is enough ---------- */
  var ptr = { x: 0, y: 0, vx: 0, vy: 0, at: 0, ball: false, id: null };
  function walls() {
    var i, s;
    for (i = 0; i < spheres.length; i++) {
      s = spheres[i];
      if (s.x < s.r) { s.x = s.r; if (s.vx < 0) { s.vx *= -0.4; } }
      else if (s.x > aspect - s.r) { s.x = aspect - s.r; if (s.vx > 0) { s.vx *= -0.4; } }
      if (s.y < floor + s.r) {
        s.y = floor + s.r;
        if (s.vy < 0) { s.vy = s.vy < -0.5 ? -s.vy * 0.38 : 0; }
        s.touch = s.ground = true;
      }
    }
  }
  function substep(h) {
    var n = spheres.length, i, j, p, a, b, s, v, dx, dy, d, d2, min, nx, ny, wa, wb, push, close, hit, brisk;
    for (i = 0; i < n; i++) {
      s = spheres[i];
      if (s === held) { s.vx = 22 * (ptr.x - s.x); s.vy = 22 * (ptr.y - s.y); } /* it follows the pointer without jumping */
      else { s.vy -= GRAVITY * h; s.vx *= KEEP; s.vy *= KEEP; }
      v = Math.sqrt(s.vx * s.vx + s.vy * s.vy);
      if (v > TOP_SPEED) { s.vx *= TOP_SPEED / v; s.vy *= TOP_SPEED / v; } /* never fast enough to pass through a neighbour */
      s.x += s.vx * h;
      s.y += s.vy * h;
      s.touch = s.ground = false;
    }
    /* the mouse is an invisible ball that shoulders the spheres aside. It grows with the pointer's speed, so a sweep scatters
       them and a slow approach lets you take the one you are pointing at */
    brisk = ptr.ball && !held ? clamp((Math.sqrt(ptr.vx * ptr.vx + ptr.vy * ptr.vy) - 0.35) / 0.65, 0, 1) : 0;
    if (brisk) {
      for (i = 0; i < n; i++) {
        s = spheres[i];
        dx = s.x - ptr.x; dy = s.y - ptr.y; min = (s.r + BALL) * brisk; d2 = dx * dx + dy * dy;
        if (d2 >= min * min || d2 < 1e-9) { continue; }
        d = Math.sqrt(d2); nx = dx / d; ny = dy / d;
        s.x += nx * (min - d) * 0.5; s.y += ny * (min - d) * 0.5;
        close = (ptr.vx - s.vx) * nx + (ptr.vy - s.vy) * ny;
        if (close > 0) { s.vx += nx * close * 1.2; s.vy += ny * close * 1.2; }
      }
    }
    for (p = 0; p < PASSES; p++) {
      for (i = 0; i < n; i++) {
        a = spheres[i];
        for (j = i + 1; j < n; j++) {
          b = spheres[j];
          dx = b.x - a.x; dy = b.y - a.y; min = a.r + b.r; d2 = dx * dx + dy * dy;
          if (d2 >= min * min) { continue; }
          wa = a === held ? 0 : a.iw; /* the sphere in hand moves the others and is not moved */
          wb = b === held ? 0 : b.iw;
          d = Math.sqrt(d2); nx = d ? dx / d : 0; ny = d ? dy / d : 1;
          push = (min - d) / (wa + wb);
          a.x -= nx * push * wa; a.y -= ny * push * wa;
          b.x += nx * push * wb; b.y += ny * push * wb;
          close = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny;
          if (close < 0) { /* only hard hits bounce, so a resting heap goes quiet */
            hit = -(1 + (close < -0.35 ? 0.32 : 0)) * close / (wa + wb);
            a.vx -= nx * hit * wa; a.vy -= ny * hit * wa;
            b.vx += nx * hit * wb; b.vy += ny * hit * wb;
          }
          a.touch = b.touch = true;
        }
      }
      walls();
    }
    /* the printed icon rolls while a sphere touches something, and its spin dies away in the air */
    for (i = 0; i < n; i++) {
      s = spheres[i];
      if (s.touch && s !== held) {
        s.w = -s.vx / s.r;
        if (s.ground) { s.vx *= 0.994; }
        if (s.vx * s.vx + s.vy * s.vy < 0.0025) { s.vx *= 0.96; s.vy *= 0.96; }
      } else {
        s.w *= 0.995;
      }
      s.spin += s.w * h;
    }
  }
  function frame(dt) {
    var i, s, moved = 0;
    for (i = 0; i < spheres.length; i++) { s = spheres[i]; s.x0 = s.x; s.y0 = s.y; }
    for (i = 0; i < 3; i++) { substep(dt / 3); }
    for (i = 0; i < spheres.length; i++) { s = spheres[i]; moved = Math.max(moved, Math.abs(s.x - s.x0) + Math.abs(s.y - s.y0)); }
    calm = moved / dt < 0.02 && !held ? calm + 1 : 0;
  }
  /* reduced motion: run the fall ahead of time */
  function settle() {
    var i;
    calm = 0;
    for (i = 0; i < 900 && calm < 40; i++) { frame(1 / 60); }
    spheres.forEach(function (s) { s.vx = s.vy = s.w = 0; });
  }
  /* every sphere starts above the view; a third of them are already labeled */
  function newBatch() {
    var order = shuffle(spheres.map(function (s, i) { return i; })), third = Math.round(spheres.length / 3), start = Math.random();
    release(false);
    hideBox();
    order.forEach(function (i, k) { var s = spheres[i]; s.labeled = k < third; s.fade = s.labeled ? 1 : 0; });
    /* the big ones tend to fall first, spread across the width, so the heap comes out level and stays under the headline */
    spheres.map(function (s) { return { s: s, key: s.r + Math.random() * 0.03 }; }).sort(function (a, b) { return b.key - a.key; }).forEach(function (o, k) {
      var s = o.s;
      s.x = s.r + ((start + k * 0.618034) % 1) * Math.max(0, aspect - 2 * s.r);
      s.y = 1.05 + s.r + (k / spheres.length) * 1.6 + Math.random() * 0.12;
      s.vx = (Math.random() - 0.5) * 0.3;
      s.vy = s.w = 0;
      s.spin = Math.random() * TAU;
    });
    count();
    calm = 0;
    if (still) { settle(); }
  }

  /* ---------- the headline, painted on the wall: white on black, the size of the drawing ---------- */
  var words = doc.createElement("canvas");
  /* the break that keeps the longest line shortest */
  function split(list, n) {
    var best = [list], score = Infinity;
    (function cut(from, left, done) {
      var all, longest, i;
      if (left === 1) {
        all = done.concat([list.slice(from)]);
        longest = Math.max.apply(null, all.map(function (l) { return l.join(" ").length; }));
        if (longest < score) { score = longest; best = all; }
        return;
      }
      for (i = from + 1; i <= list.length - left + 1; i++) { cut(i, left - 1, done.concat([list.slice(from, i)])); }
    })(0, Math.min(n, list.length), []);
    return best;
  }
  function paintWords(w, h) {
    var x, tall = w < h, lines = split(String(P.heading).split(/\s+/), tall ? 3 : 2), rows, widest, size, lead, top;
    words.width = w;
    words.height = h;
    x = words.getContext("2d");
    x.fillStyle = "#000";
    x.fillRect(0, 0, w, h);
    function font(italic, px) { x.font = (italic ? "italic " : "") + "400 " + px + "px " + SERIF; if ("letterSpacing" in x) { x.letterSpacing = (-0.02 * px) + "px"; } }
    /* like every heading on the site, the last word is in italic */
    rows = lines.map(function (l, i) { return i < lines.length - 1 ? { up: l.join(" "), it: "" } : { up: l.slice(0, -1).join(" ") + (l.length > 1 ? " " : ""), it: l[l.length - 1] }; });
    function widths(row, px) {
      var a, b;
      font(false, px); a = row.up ? x.measureText(row.up).width : 0;
      font(true, px); b = row.it ? x.measureText(row.it).width : 0;
      return [a, b];
    }
    widest = Math.max.apply(null, rows.map(function (r) { var m = widths(r, 100); return m[0] + m[1]; }));
    size = Math.min(w * 0.94 / widest * 100, h * (tall ? 0.39 : 0.42) / (rows.length * 0.95));
    lead = size * 0.95;
    top = Math.max(h * (tall ? 0.192 : 0.155), h * 0.35 - lead * rows.length / 2); /* clear of the corners and the menu */
    x.fillStyle = "#fff";
    rows.forEach(function (r, i) {
      var m = widths(r, size), left = (w - m[0] - m[1]) / 2, y = top + lead * i + size * 0.76;
      if (r.up) { font(false, size); x.fillText(r.up, left, y); }
      if (r.it) { font(true, size); x.fillText(r.it, left + m[0], y); }
    });
  }

  /* ---------- light: one fragment shader. For each pixel it finds the highest sphere, or the wall behind, and lights that point,
     looking at every other sphere for its shadow (whose edge widens with distance), the sky it hides and the colour it bounces ---------- */
  var FRAG = [
    "precision highp float;",
    "uniform vec4 uSphere[36];",
    "uniform vec2 uRes;",
    "uniform vec3 uLight, uPaper, uInk, uVideo, uAudio, uText, uImage, uWall, uLetters, uBg;",
    "uniform float uFade;",
    "uniform sampler2D tWords, tIcons;",
    /* w packs: raw colour (0 or 1) + 2 x kind (0-3) + 8 x label fade (0-4), and the spin as the fraction */
    "vec3 colourOf(float v) {",
    "  float n = floor(v);",
    "  vec3 raw = mod(n, 2.0) < 0.5 ? uPaper : uInk;",
    "  float k = mod(floor(n / 2.0), 4.0);",
    "  vec3 data = k < 0.5 ? uVideo : k < 1.5 ? uAudio : k < 2.5 ? uText : uImage;",
    "  return mix(raw, data, floor(n / 8.0) / 4.0);",
    "}",
    "vec3 shade(vec3 p, vec3 n, vec3 albedo, int self, out float shadow) {",
    "  shadow = 1.0;",
    "  float open = 1.0;",
    "  vec3 bounce = vec3(0.0);",
    "  for (int j = 0; j < 36; j++) {",
    "    vec4 s = uSphere[j];",
    "    if (j == self || s.z <= 0.0) continue;",
    "    vec3 to = vec3(s.xy, s.z) - p;",
    "    float along = dot(to, uLight);",
    "    if (along > 0.0) shadow *= smoothstep(-1.0, 1.0, (length(to - uLight * along) - s.z) / (along * 0.16 + 0.0004));",
    "    float d2 = dot(to, to);",
    "    float f = max(dot(n, to) * inversesqrt(d2), 0.0) * s.z * s.z / d2;",
    "    open -= f * 0.85;",
    "    bounce += f * colourOf(s.w);",
    "  }",
    "  vec3 sky = mix(vec3(0.62, 0.56, 0.5), vec3(1.0), n.y * 0.5 + 0.5);",
    "  return albedo * (sky * 0.5 * max(open, 0.0) + vec3(0.86 * max(dot(n, uLight), 0.0) * shadow) + bounce * 0.55);",
    "}",
    "float melt() {",                                   /* 0 at the stage's edges, where it becomes the page */
    "  vec2 u = gl_FragCoord.xy / uRes;",
    "  return smoothstep(0.0, 0.13, min(u.x, 1.0 - u.x)) * smoothstep(0.0, 0.17, u.y) * smoothstep(0.0, 0.24, 1.0 - u.y);",
    "}",
    "vec3 wall(vec2 q) {",
    "  float paint = texture2D(tWords, vec2(q.x * uRes.y / uRes.x, 1.0 - q.y)).r;",
    "  float shadow;",
    "  vec3 c = shade(vec3(q, 0.0), vec3(0.0, 0.0, 1.0), mix(uWall, uLetters, paint), -1, shadow);",
    "  return mix(uBg, c, max(melt(), paint));",
    "}",
    "void main() {",
    "  vec2 q = gl_FragCoord.xy / uRes.y;",
    "  vec4 s = vec4(0.0, 0.0, 0.0, 0.0);",
    "  int self = -1;",
    "  float height = 0.0;",
    "  for (int i = 0; i < 36; i++) {",
    "    vec4 c = uSphere[i];",
    "    vec2 d = q - c.xy;",
    "    float h2 = c.z * c.z - dot(d, d);",
    "    if (h2 > 0.0) { float h = c.z + sqrt(h2); if (h > height) { height = h; self = i; s = c; } }",
    "  }",
    /* the icon, in the sphere's own coordinates, turned by its spin */
    "  vec2 d = q - s.xy;",
    "  float turn = fract(s.w) * 6.2831853, co = cos(turn), si = sin(turn);",
    "  vec2 at = mat2(co, -si, si, co) * d / max(s.z * 0.65, 0.0001);",
    "  float kind = mod(floor(floor(s.w) / 2.0), 4.0);",
    "  float icon = texture2D(tIcons, vec2((kind + clamp(at.x * 0.5 + 0.5, 0.0, 1.0)) * 0.25, clamp(0.5 - at.y * 0.5, 0.0, 1.0))).r;",
    "  icon *= step(max(abs(at.x), abs(at.y)), 1.0);",
    "  float edge = self < 0 ? 0.0 : (s.z - length(d)) * uRes.y;", /* pixels inside the rim */
    "  vec3 col = vec3(0.0);",
    "  if (edge < 2.0) col = wall(q);",
    "  if (self >= 0) {",
    "    vec3 n = vec3(d, sqrt(max(s.z * s.z - dot(d, d), 0.0))) / s.z;",
    "    vec3 base = colourOf(s.w);",
    "    base = dot(base, vec3(0.21, 0.72, 0.07)) > 0.16 ? base * (1.0 - 0.8 * icon) : mix(base, uPaper, 0.78 * icon);",
    "    float shadow;",
    "    vec3 c = shade(vec3(q, height), n, base, self, shadow);",
    /* gloss: a softbox and a strip light reflected in the surface, and the wall in the rim */
    "    vec3 r = reflect(vec3(0.0, 0.0, -1.0), n);",
    "    vec2 b = abs(r.xy - uLight.xy) - vec2(0.10, 0.15) + 0.035;",
    "    float soft = length(max(b, 0.0)) + min(max(b.x, b.y), 0.0) - 0.035;",
    "    float gloss = (1.0 - smoothstep(-0.02, 0.02, soft)) * 0.5 + exp(-max(soft, 0.0) * 11.0) * 0.06;",
    "    float strip = (r.x - 0.72) / 0.035;",
    "    gloss += exp(-strip * strip) * (1.0 - smoothstep(0.2, 0.75, abs(r.y))) * 0.22;",
    "    c += vec3(gloss) * mix(0.15, 1.0, shadow);",
    "    c = mix(c, uWall * 3.0, pow(1.0 - clamp(n.z, 0.0, 1.0), 4.0) * 0.34);",
    "    col = edge < 2.0 ? mix(col, c, clamp(edge / 2.0, 0.0, 1.0)) : c;", /* soft edges without multisampling */
    "  }",
    "  col = pow(max(col, 0.0), vec3(1.0 / 2.2));",
    "  col = mix(pow(mix(uBg, uWall, melt()), vec3(1.0 / 2.2)), col, uFade);",
    "  col += (fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - 0.5) / 255.0;", /* dither against banding */
    "  gl_FragColor = vec4(col, 1.0);",
    "}"
  ].join("\n");

  var gl = null, ctx = null, U = {}, wordsTex = null, data = new Float32Array(SLOTS * 4), lean = [0, 0], leanTo = [0, 0];
  function canGL() {
    var t = doc.createElement("canvas").getContext("webgl"), hp, ok, lose;
    if (!t) { return false; }
    hp = t.getShaderPrecisionFormat(t.FRAGMENT_SHADER, t.HIGH_FLOAT);
    ok = t.getParameter(t.MAX_FRAGMENT_UNIFORM_VECTORS) >= 64 && !!hp && hp.precision > 0;
    lose = t.getExtension("WEBGL_lose_context");
    if (lose) { lose.loseContext(); }
    return ok;
  }
  function texture(g, unit, source, mipmaps) {
    var t = g.createTexture();
    g.activeTexture(g.TEXTURE0 + unit);
    g.bindTexture(g.TEXTURE_2D, t);
    g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE);
    g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE);
    g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, mipmaps ? g.LINEAR_MIPMAP_LINEAR : g.LINEAR);
    g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MAG_FILTER, g.LINEAR);
    if (source) { g.texImage2D(g.TEXTURE_2D, 0, g.RGB, g.RGB, g.UNSIGNED_BYTE, source); }
    if (source && mipmaps) { g.generateMipmap(g.TEXTURE_2D); }
    return t;
  }
  function startGL() {
    var g = canvas.getContext("webgl", { alpha: false, antialias: false, depth: false, stencil: false }), program, ok = true;
    if (!g) { return false; }
    program = g.createProgram();
    [[g.VERTEX_SHADER, "attribute vec2 p;void main(){gl_Position=vec4(p,0.0,1.0);}"], [g.FRAGMENT_SHADER, FRAG]].forEach(function (src) {
      var s = g.createShader(src[0]);
      g.shaderSource(s, src[1]);
      g.compileShader(s);
      ok = ok && g.getShaderParameter(s, g.COMPILE_STATUS);
      g.attachShader(program, s);
    });
    g.linkProgram(program);
    if (!ok || !g.getProgramParameter(program, g.LINK_STATUS)) { return false; }
    g.useProgram(program);
    g.bindBuffer(g.ARRAY_BUFFER, g.createBuffer());
    g.bufferData(g.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), g.STATIC_DRAW);
    g.enableVertexAttribArray(g.getAttribLocation(program, "p"));
    g.vertexAttribPointer(g.getAttribLocation(program, "p"), 2, g.FLOAT, false, 0, 0);
    ["uSphere", "uRes", "uLight", "uPaper", "uInk", "uVideo", "uAudio", "uText", "uImage", "uWall", "uLetters", "uBg", "uFade", "tWords", "tIcons"].forEach(function (n) { U[n] = g.getUniformLocation(program, n); });
    /* the shader works in linear light */
    g.uniform3fv(U.uPaper, linear(PAPER).map(function (v) { return v * 0.88; }));
    g.uniform3fv(U.uInk, linear(INK));
    g.uniform3fv(U.uVideo, linear(DATA[0]));
    g.uniform3fv(U.uAudio, linear(DATA[1]));
    g.uniform3fv(U.uText, linear(DATA[2]));
    g.uniform3fv(U.uImage, linear(DATA[3]));
    g.uniform3fv(U.uWall, linear(WALL));
    g.uniform3fv(U.uLetters, linear(PAPER));
    g.uniform3fv(U.uBg, linear(BG));
    g.uniform1i(U.tWords, 0);
    g.uniform1i(U.tIcons, 1);
    texture(g, 1, iconAtlas(), true);
    wordsTex = texture(g, 0, null, false);
    gl = g;
    return true;
  }
  /* the flat drawing needs a canvas of its own: one that has had a WebGL context can't give a 2D one */
  function flat() {
    var fresh = canvas.cloneNode(false);
    stage.replaceChild(fresh, canvas);
    canvas = fresh;
    gl = null;
    ctx = canvas.getContext("2d");
  }

  function drawFlat(fade) {
    var w = canvas.width, h = canvas.height;
    ctx.globalCompositeOperation = "source-over";
    ctx.globalAlpha = 1;
    ctx.fillStyle = rgb(WALL);
    ctx.fillRect(0, 0, w, h);
    /* the wall melts into the page at all four edges */
    [[0, 0, w * 0.13, 0], [w, 0, w * 0.87, 0], [0, 0, 0, h * 0.24], [0, h, 0, h * 0.83]].forEach(function (e) {
      var g = ctx.createLinearGradient(e[0], e[1], e[2], e[3]);
      g.addColorStop(0, rgb(BG));
      g.addColorStop(1, rgb(BG, 0));
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
    });
    ctx.globalCompositeOperation = "screen";
    ctx.globalAlpha = 0.93 * fade;
    ctx.drawImage(words, 0, 0);
    ctx.globalCompositeOperation = "source-over";
    ctx.globalAlpha = fade;
    spheres.forEach(function (s) {
      var x = s.x * h, y = (1 - s.y) * h, r = s.r * h, base = mix(s.raw ? INK : PAPER, DATA[s.type], s.fade);
      var light = base[0] * 0.3 + base[1] * 0.6 + base[2] * 0.1 > 0.45, shine = ctx.createRadialGradient(x - r * 0.35, y - r * 0.42, 0, x - r * 0.1, y - r * 0.1, r * 1.15);
      shine.addColorStop(0, "rgba(255,255,255,.6)");
      shine.addColorStop(0.28, "rgba(255,255,255,.08)");
      shine.addColorStop(0.65, "rgba(0,0,0,0)");
      shine.addColorStop(1, "rgba(0,0,0,.42)");
      ctx.beginPath();
      ctx.arc(x, y, r, 0, TAU);
      ctx.fillStyle = rgb(base);
      ctx.fill();
      ctx.fillStyle = shine;
      ctx.fill();
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(-s.spin);
      ctx.scale(r / 21, r / 21);
      ctx.translate(-12, -12);
      ctx.lineWidth = 1.9;
      ctx.lineCap = ctx.lineJoin = "round";
      ctx.strokeStyle = light ? "rgba(7,8,10,.8)" : "rgba(242,239,231,.85)";
      ctx.stroke(ICONS[s.type]);
      ctx.restore();
    });
    ctx.globalAlpha = 1;
  }
  function render(fade) {
    var i, s, turn, x, y, len;
    if (!gl) { if (ctx) { drawFlat(fade); } return; }
    data.fill(0);
    for (i = 0; i < spheres.length; i++) {
      s = spheres[i];
      turn = s.spin / TAU;
      data[i * 4] = s.x;
      data[i * 4 + 1] = s.y;
      data[i * 4 + 2] = s.r;
      data[i * 4 + 3] = s.raw + 2 * s.type + 8 * Math.round(s.fade * 4) + Math.min(0.999, turn - Math.floor(turn));
    }
    /* the key light is up, to the left and toward the viewer, and leans a little with the mouse */
    x = -0.42 + lean[0] * 0.18;
    y = 0.62 + lean[1] * 0.12;
    len = Math.sqrt(x * x + y * y + 0.4096);
    gl.uniform4fv(U.uSphere, data);
    gl.uniform3f(U.uLight, x / len, y / len, 0.64 / len);
    gl.uniform1f(U.uFade, fade);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }

  /* ---------- running: only while the section is on screen, the tab is open and something is moving ---------- */
  var raf = 0, last = 0, visible = false, ready = false, starting = false, born = 0, quality = 1, slow = 0, fast = 0;
  /* the drawing's size; it gives up resolution on a slow device and takes it back on a fast one */
  function buffer() {
    var dpr = Math.min(window.devicePixelRatio || 1, W < 760 ? 1.5 : 1.75) * quality;
    var w = Math.max(2, Math.round(W * dpr)), h = Math.max(2, Math.round(H * dpr));
    canvas.width = w;
    canvas.height = h;
    paintWords(w, h);
    if (gl) {
      gl.viewport(0, 0, w, h);
      gl.uniform2f(U.uRes, w, h);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, wordsTex);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, words);
    }
  }
  function pace(gap) {
    if (!gap || gap > 200) { return; }
    if (gap > 22) { slow++; } else { fast++; }
    if (slow >= 20) { slow = fast = 0; if (quality > 0.5) { quality = Math.max(0.5, Math.round((quality - 0.1) * 10) / 10); buffer(); } }
    else if (fast >= 240) { slow = fast = 0; if (quality < 1) { quality = Math.min(1, Math.round((quality + 0.1) * 10) / 10); buffer(); } }
  }
  function faded() { return still ? 1 : clamp((performance.now() - born) / 600, 0, 1); }
  function wake() { if (!raf && ready && visible && !doc.hidden) { last = 0; raf = requestAnimationFrame(tick); } }
  function tick(now) {
    var gap = last ? now - last : 0, dt = gap ? clamp(gap / 1000, 1 / 240, 1 / 30) : 1 / 60, changing = false, fade, i, s;
    raf = 0;
    if (!visible || doc.hidden) { return; }
    last = now;
    pace(gap);
    if (performance.now() - ptr.at > 80) { ptr.vx = ptr.vy = 0; }
    frame(dt);
    for (i = 0; i < spheres.length; i++) {
      s = spheres[i];
      if (s.labeled && s.fade < 1) { s.fade = still ? 1 : Math.min(1, s.fade + dt / 0.3); changing = true; }
    }
    lean[0] += (leanTo[0] - lean[0]) * 0.12;
    lean[1] += (leanTo[1] - lean[1]) * 0.12;
    fade = faded();
    render(fade);
    placeBox();
    if (calm < 90 || held || changing || fade < 1) { raf = requestAnimationFrame(tick); } /* a heap at rest costs nothing */
  }

  /* ---------- the box, the tag and the counter ---------- */
  var boxed = null, boxTimer = 0;
  function tagOf(s, type) { return fill(P.tag, { type: type, label: s.label }); }
  function showBox(s) {
    clearTimeout(boxTimer);
    boxed = s;
    box.style.setProperty("--pl-c", "var(--fl-" + TYPES[s.type] + ")");
    tag.textContent = tagOf(s, (P.types || {})[TYPES[s.type]] || TYPES[s.type]);
    box.classList.add("is-on");
    placeBox();
  }
  function hideBox() { clearTimeout(boxTimer); boxed = null; box.classList.remove("is-on"); }
  function placeBox() {
    if (!boxed) { return; }
    var r = boxed.r * H + 8, x = boxed.x * H, y = (1 - boxed.y) * H;
    box.style.transform = "translate(" + (x - r).toFixed(1) + "px," + (y - r).toFixed(1) + "px)";
    box.style.width = box.style.height = (2 * r).toFixed(1) + "px";
    box.classList.toggle("tag-low", y - r < 40);
    box.classList.toggle("tag-end", x - r + tag.offsetWidth > W - 8);
  }
  /* the only number here is this visit's labels */
  function tally() {
    var n = spheres.filter(function (s) { return s.labeled; }).length;
    return n === spheres.length ? P.done : fill(P.count, { n: n, total: spheres.length });
  }
  function count(announcement) {
    var t = tally();
    shown.textContent = t;
    said.textContent = announcement || t;
    button.classList.toggle("is-done", spheres.every(function (s) { return s.labeled; }));
  }
  function pick(s) {
    if (!s.labeled) {
      s.labeled = true;
      count(fill(P.announce, { tag: tagOf(s, String((P.types || {})[TYPES[s.type]] || TYPES[s.type]).toLowerCase()), count: tally() }));
    }
    showBox(s);
  }

  /* ---------- hands ---------- */
  function world(e) { var r = canvas.getBoundingClientRect(); return { x: (e.clientX - r.left) / r.height, y: 1 - (e.clientY - r.top) / r.height }; }
  /* the sphere under the pointer, or failing that the nearest one within a few pixels (more for a finger) */
  function nearest(q, type) {
    var best = null, gap = (type === "mouse" ? 8 : 14) / H;
    spheres.forEach(function (s) {
      var d = Math.sqrt((q.x - s.x) * (q.x - s.x) + (q.y - s.y) * (q.y - s.y)) - s.r;
      if (d < gap) { gap = d; best = s; }
    });
    return best;
  }
  function release(thrown) {
    if (!held) { return; }
    var v = Math.sqrt(ptr.vx * ptr.vx + ptr.vy * ptr.vy), k = !thrown || performance.now() - ptr.at > 90 ? 0 : Math.min(1, TOP_SPEED / (v || 1));
    held.vx = ptr.vx * k; /* it flies on at the pointer's speed */
    held.vy = ptr.vy * k;
    held = null;
    clearTimeout(boxTimer);
    boxTimer = setTimeout(hideBox, 1600);
  }
  stage.addEventListener("pointerdown", function (e) {
    var q, s;
    if (!ready || held || e.target !== canvas || e.button > 0) { return; }
    q = world(e);
    s = nearest(q, e.pointerType);
    ptr.x = q.x; ptr.y = q.y; ptr.vx = ptr.vy = 0; ptr.at = performance.now(); ptr.ball = false;
    arm();
    if (s) {
      held = s;
      ptr.id = e.pointerId;
      try { canvas.setPointerCapture(e.pointerId); } catch (err) {}
      if (e.pointerType === "mouse") { canvas.style.cursor = "grabbing"; e.preventDefault(); }
      pick(s);
      calm = 0;
    }
    wake();
  });
  stage.addEventListener("pointermove", function (e) {
    var q, now, dt, k;
    if (!ready || (held && e.pointerId !== ptr.id)) { return; }
    if (e.target !== canvas && !held) { ptr.ball = false; return; }
    q = world(e);
    now = performance.now();
    dt = (now - ptr.at) / 1000;
    if (dt > 0 && dt < 0.1) {
      k = dt < 0.008 ? 0.3 : 0.6;
      ptr.vx += ((q.x - ptr.x) / Math.max(dt, 0.008) - ptr.vx) * k;
      ptr.vy += ((q.y - ptr.y) / Math.max(dt, 0.008) - ptr.vy) * k;
    } else {
      ptr.vx = ptr.vy = 0;
    }
    ptr.x = q.x; ptr.y = q.y; ptr.at = now;
    /* a finger is not a ball: on touch only the sphere being dragged pushes the others */
    ptr.ball = e.pointerType === "mouse" && !held;
    if (e.pointerType === "mouse") {
      canvas.style.cursor = held ? "grabbing" : nearest(q, "mouse") ? "grab" : "";
      if (!still) { leanTo = [q.x / aspect - 0.5, q.y - 0.5]; }
    }
    arm();
    wake();
  });
  ["pointerup", "pointercancel", "lostpointercapture"].forEach(function (name) {
    stage.addEventListener(name, function (e) {
      if (held && e.pointerId === ptr.id) { release(name === "pointerup"); wake(); }
      if (e.pointerType !== "mouse") { ptr.ball = false; }
    });
  });
  stage.addEventListener("pointerleave", function () { ptr.ball = false; });
  /* a finger that lands on a sphere takes it; anywhere else the swipe scrolls the page */
  stage.addEventListener("touchstart", function (e) {
    if (ready && e.target === canvas && nearest(world(e.changedTouches[0]), "touch")) { e.preventDefault(); }
  }, { passive: false });
  stage.addEventListener("contextmenu", function (e) { if (held) { e.preventDefault(); } });

  /* ---------- every so often, one hops ---------- */
  var hopTimer = 0;
  function arm() { clearTimeout(hopTimer); if (!still) { hopTimer = setTimeout(hop, 5200); } }
  function hop() {
    if (ready && visible && !doc.hidden && !held) {
      /* one from the top of the pile, and only a little way, so the rest stay put */
      var top = spheres.slice().sort(function (a, b) { return b.y + b.r - a.y - a.r; });
      var s = top[Math.floor(Math.random() * Math.min(7, top.length))];
      s.vy = 0.55 + Math.random() * 0.15;
      s.vx = (Math.random() - 0.5) * 0.16;
      calm = 0;
      wake();
    }
    arm();
  }

  button.addEventListener("click", function () {
    if (!ready) { return; }
    newBatch();
    render(faded());
    arm();
    wake();
  });

  /* ---------- start ---------- */
  function layout() {
    var w = stage.clientWidth, h = stage.clientHeight, narrow;
    if (!w || !h || (w === W && h === H)) { return; }
    W = w;
    H = h;
    aspect = w / h;
    floor = (w > 560 ? 82 : 68) / h; /* the spheres rest just above the counter and the button */
    narrow = aspect < 0.8;
    if (narrow !== phone) {
      phone = narrow;
      held = null;
      makeSpheres();
      if (ready) { newBatch(); }
    } else {
      size();
    }
    if (ready) {
      buffer();
      calm = 0;
      if (still) { settle(); }
      render(faded());
      placeBox();
      wake();
    }
  }
  /* the first time enough of the section is on screen: wait for both serif styles, paint the wall and let the spheres fall */
  function begin() {
    if (starting) { return; }
    starting = true;
    var fonts = doc.fonts && doc.fonts.load ? Promise.all([doc.fonts.load('400 100px "Instrument Serif"'), doc.fonts.load('italic 400 100px "Instrument Serif"')]) : Promise.resolve();
    Promise.race([fonts, new Promise(function (ok) { setTimeout(ok, 3000); })]).catch(function () {}).then(function () {
      ready = true;
      buffer();
      newBatch();
      born = performance.now();
      render(faded());
      arm();
      wake();
    });
  }

  if (!canGL() || !startGL()) { flat(); }
  canvas.addEventListener("webglcontextlost", function (e) {
    e.preventDefault();
    flat();
    if (ready) { buffer(); render(1); }
  });
  layout();
  if ("ResizeObserver" in window) { new ResizeObserver(layout).observe(stage); } else { window.addEventListener("resize", layout); }
  doc.addEventListener("visibilitychange", wake);
  if ("IntersectionObserver" in window) {
    /* merely touching the edge of the window doesn't count as on screen */
    new IntersectionObserver(function (en) { visible = en[en.length - 1].isIntersecting; if (visible) { wake(); } }, { rootMargin: "-1px 0px" }).observe(stage);
    var first = new IntersectionObserver(function (en) {
      if (en[en.length - 1].intersectionRatio >= 0.35) { first.disconnect(); visible = true; begin(); }
    }, { threshold: [0.35] });
    first.observe(stage);
  } else {
    visible = true;
    begin();
  }
})();
