/* The data strands: fibres of light that enter as one bundle at the left and fan out behind the top of every page. They gather into
   a bright knot where the visitor points. They are streams of data: a light packet that passes through the knot, or is hit by the
   pulse a click sends out, gets labeled and turns from a dim warm white to mint.
   One fixed canvas (.strands) behind the page. At the top of a page the fan follows the page's own anchors (the page header on inner
   pages, the robot on the story page). For the first screen of scrolling it drifts up at 30% of the scroll speed and relaxes into a
   calm, wide fan, then holds still as a background. The further down the page, the softer and fainter it gets (strength k, from 1 down
   to a floor): it never disappears, except on the story page, where it hands over to the 3D story.
   Home (strands.trail): one trail instead of the fan. The strands come out from behind the ID card as one bundle, open out, weave
   down the whole page behind the sections and gather again into the email button in Contact, where the card around it lights up.
   The trail is laid out in page coordinates and only the stretch on screen is drawn, so it scrolls with the page. Its strength
   follows the visitor: full at the top and at Contact, faint while a section fills the screen, a little brighter between sections.
   In the light theme the same strands are drawn as coloured ink on the page instead of light (the colours: --st1 to --st3 in css/style.css).
   Settings: strands in js/content.js. Plain WebGL, no libraries. With reduced motion or data saver the strands are drawn still and
   redrawn only when the strength or layout changes; without WebGL the same still shapes are drawn on a 2D canvas. */
(function () {
  "use strict";
  var doc = document, root = doc.documentElement, body = doc.body;
  var S = (window.PORTFOLIO || {}).strands, page = body && body.getAttribute("data-page");
  if (!S || !S.enabled || (S.pages || []).indexOf(page) < 0) { return; }
  function num(v, d) { return typeof v === "number" && isFinite(v) ? v : d; }
  var FD = S.fade || {}, FLOOR = num(FD.floor, 0.16), DEPTH = page === "home" ? num(FD.home, 2.5) : num(FD.pages, 1.5);
  var K0 = page === "work" ? num(FD.workStart, 0.55) : 1, STORY = page === "story", hx = page === "home" ? doc.getElementById("hx") : null;
  var TR = S.trail || {}, TRAIL = !!hx && TR.enabled !== false, TFLOOR = num(TR.floor, 0.3);
  var VF = TRAIL ? TFLOOR * 0.75 : FLOOR; /* the strength at which the strands are at their vaguest */

  var canvas = doc.createElement("canvas");
  canvas.className = "strands";
  canvas.setAttribute("aria-hidden", "true");
  body.insertBefore(canvas, body.firstChild);

  var TAU = Math.PI * 2;
  var FLOATS = 9; /* per vertex: position 2, normal 2, side, palette position, brightness, width, packet label */
  var wideQ = window.matchMedia("(min-width: 1000px)"), cn = navigator.connection;
  var still = window.matchMedia("(prefers-reduced-motion: reduce)").matches || !!(cn && cn.saveData);

  var W = 0, H = 0, dpr = 1, wide = wideQ.matches;
  var strands = [], M = 0, verts = null, lite = false;
  var P = null, L = null;                                   /* anchors at the top of the page (page coordinates), and as drawn now */
  var k = K0, v = 0, kDrawn = -1, sy = 0, kT = K0, scrollAt = -1e9; /* strength, vagueness (0 clear, 1 at the floor), the scroll it was worked out for, the strength it eases to (the trail), the last scroll */
  /* the trail (home): its start behind the ID card (x0, y0) and its end at the email button (x1, y1) in page coordinates, how far it
     swings across (amp) and opens out (sp), the tops of the sections (cuts); Y0 and Y1: the stretch drawn now, in screen coordinates */
  var T = { x0: 0, y0: 0, x1: 0, y1: 1, amp: 0.3, ph: 0, sp: 0, fade: 60, cuts: [], card: null, endEl: null, linked: false }, Y0 = 0, Y1 = 0;
  var PAL, TEXT;
  var A = { x: 0, y: 0, s: 0.55, invR2: 1 };               /* the attractor: where the knot is, and how strong */
  var ptr = { x: 0, y: 0, at: -1e9 }, dragging = false, pulses = [];
  var time = 0, wt = 0, raf = 0, last = 0, acc = 0, light = false, shown = false, others = 0, built = false;
  var pace = { skip: 30, sum: 0, n: 0 };
  var gl = null, G = null;

  function clamp(x, a, b) { return x < a ? a : x > b ? b : x; }
  function smoothstep(t) { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); }
  function mix(a, b, t) { return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; }
  function lerp(a, b, t) { return a + (b - a) * t; }

  /* ---------- colours, read from the CSS ---------- */
  function readColours() {
    var probe = doc.createElement("canvas").getContext("2d"), css = window.getComputedStyle(root);
    function colour(name, fallback) {
      probe.fillStyle = fallback;
      probe.fillStyle = css.getPropertyValue(name).trim() || fallback;
      var c = probe.fillStyle;
      if (c.charAt(0) === "#") { return [1, 3, 5].map(function (i) { return parseInt(c.substr(i, 2), 16) / 255; }); }
      return c.match(/[\d.]+/g).slice(0, 3).map(function (n) { return n / 255; });
    }
    light = root.getAttribute("data-theme") === "light";
    PAL = [colour("--st1", "#6fe3a9"), colour("--st2", "#53d0c4"), colour("--st3", "#708aff")]; /* mint, teal, indigo */
    TEXT = colour("--tx", "#f2efe7");
  }

  /* ---------- strength: clear at the top, vague further down ---------- */
  function strength(y) {
    if (STORY) { /* fades out by the end of the hero scene, where the 3D story takes over */
      var hs = doc.getElementById("hero-scene"), end = hs ? hs.getBoundingClientRect().bottom + y - H / 2 : H;
      return 1 - smoothstep(y / Math.max(1, end));
    }
    if (TRAIL) { return trailStrength(y); }
    return K0 + (FLOOR - K0) * smoothstep(y / Math.max(1, DEPTH * H));
  }
  function setK(x) {
    k = x;
    v = clamp((1 - k) / (1 - VF), 0, 1);
    var r = Math.round(k * 100) / 100;
    if (canvas.getAttribute("data-k") !== String(r)) { canvas.setAttribute("data-k", String(r)); }
  }
  /* the trail eases to its new strength while the strands move (see frame); everywhere else the strength follows the scroll at once */
  function setScroll() {
    sy = window.pageYOffset || 0;
    kT = strength(sy);
    if (!TRAIL || !moving()) { setK(kT); }
  }
  function low() { return k <= (TRAIL ? TFLOOR : FLOOR) + 0.005; } /* at (or under) the floor */

  /* ---------- layout: where the fan lies at the top of the page ---------- */
  function rectOf(sel, scope) {
    var e = (scope || doc).querySelector(sel);
    if (!e) { return null; }
    var r = e.getBoundingClientRect();
    if (!r.width && !r.height) { return null; }
    return { x: r.left, y: r.top + sy, w: r.width, h: r.height };
  }
  /* the calm, wide fan the anchors relax into after the first screen of scrolling */
  function calm() {
    return { src: H * 0.45, top: H * 0.25, bot: H * 0.8, floor: null, u0: 0.3, ul: 0.55, amp: H, box: { x: W * 0.55, y: H * 0.25, w: W * 0.4, h: H * 0.55 } };
  }
  function measure() {
    W = canvas.clientWidth || window.innerWidth;
    H = canvas.clientHeight || window.innerHeight;
    wide = wideQ.matches;
    var a = null, t, b;
    if (TRAIL) { trailMeasure(); P = calm(); return; }
    if (hx) { /* home without the trail: the fan over the hero and the ID card */
      var hr = rectOf("#hx") || { x: 0, y: 0, w: W, h: H };
      var card = rectOf(".ly-view", hx) || rectOf(".hx-fig", hx) || { x: hr.x + W * 0.6, y: hr.y, w: W * 0.4, h: hr.h };
      a = { u0: 0.38, ul: 0.5, amp: hr.h, box: card, floor: null };
      if (wide) {
        var chip = rectOf(".hero-k", hx);
        a.src = hr.y + hr.h * 0.15;
        if (chip) { a.src = Math.max(hr.y + 8, Math.min(a.src, chip.y - 18)); }
        a.top = card.y - hr.h * 0.04;
        a.bot = card.y + card.h;
      } else {
        var links = rectOf(".hero-links", hx) || rectOf(".hx-main", hx);
        a.src = a.top = card.y;
        a.bot = card.y + card.h;
        a.floor = links ? links.y + links.h + 10 : null;
      }
    } else if (STORY) { /* the story: level with the headline, fanning out behind the robot */
      t = rectOf(".st-h1");
      b = rectOf(".st-anchor");
      if (t && b) {
        a = { src: t.y + t.h / 2, top: b.y, bot: b.y + b.h, u0: 0.3, ul: 0.5, amp: H, box: b, floor: wide ? null : t.y };
        if (!wide) { a.src = Math.max(a.src, t.y + 6); }
      }
    } else { /* inner pages: level with the page title, over the right half of the header */
      var head = doc.querySelector(".phead");
      t = head && rectOf(".ptitle", head);
      b = head && rectOf(".phead");
      if (t && b) {
        a = wide ?
          { src: t.y + t.h / 2, top: b.y, bot: b.y + b.h * 1.12, u0: 0.5, ul: 0.4, amp: H, box: { x: W * 0.55, y: b.y, w: W * 0.4, h: b.h }, floor: null } :
          { src: t.y + t.h * 0.5, top: t.y, bot: b.y + b.h * 1.1, u0: 0.5, ul: 0.4, amp: H, box: { x: W * 0.5, y: t.y, w: W * 0.45, h: b.y + b.h - t.y }, floor: t.y };
      }
    }
    P = a || calm();
  }
  /* the anchors as drawn at this scroll position: the page's own, drifting up at 30% of the scroll, relaxing into the calm fan */
  function anchors() {
    if (TRAIL) { trailAnchors(); return; }
    var c = calm();
    if (still) { L = P; return; }
    var b = smoothstep(sy / Math.max(1, H)), d = 0.3 * Math.min(sy, H);
    function at(x) { return x - d; }
    L = {
      src: lerp(at(P.src), c.src, b), top: lerp(at(P.top), c.top, b), bot: lerp(at(P.bot), c.bot, b),
      u0: lerp(P.u0, c.u0, b), ul: lerp(P.ul, c.ul, b), amp: lerp(P.amp, c.amp, b),
      floor: P.floor === null || b > 0.98 ? null : lerp(at(P.floor), c.top - 40, b),
      box: { x: lerp(P.box.x, c.box.x, b), y: lerp(at(P.box.y), c.box.y, b), w: lerp(P.box.w, c.box.w, b), h: lerp(P.box.h, c.box.h, b) }
    };
  }

  /* ---------- home: the trail, from behind the ID card down the page to the email button in Contact ---------- */
  function trailMeasure() {
    var card = rectOf(".ly-view", hx) || rectOf(".hx-fig", hx) || rectOf("#hx") || { x: W * 0.55, y: 0, w: W * 0.35, h: H * 0.7 };
    T.card = card;
    T.x0 = card.x + card.w / 2;
    T.y0 = card.y + card.h * 0.5;           /* it starts out of sight, behind the middle of the card */
    T.fade = Math.max(40, card.h * 0.3);
    T.endEl = doc.querySelector("#contact .mail") || doc.querySelector("#contact .ct-btns");
    if (!trailEnd()) { /* Contact is not built yet: the trail runs to the bottom of the page for now */
      T.x1 = W * 0.5;
      T.y1 = Math.max(T.y0 + H, Math.max(root.scrollHeight, body.scrollHeight) - H * 0.4);
    }
    T.sp = wide ? Math.min(260, W * 0.2) : W * 0.34;
    T.amp = wide ? 0.3 : 0.24;
    T.ph = Math.asin(clamp((T.x0 / W - 0.5) / T.amp, -1, 1)); /* the swing starts where the card is */
    T.cuts = [];
    [].forEach.call(doc.querySelectorAll("#main > section, #main > div"), function (e, i) {
      var r = e.getBoundingClientRect();
      if (i && r.height) { T.cuts.push(r.top + sy); }
    });
  }
  /* the end: just inside the left end of the email button, read live as it comes near (the contact card rises in as it is revealed) */
  function trailEnd() {
    var e = T.endEl;
    if (!e || !e.isConnected) { return false; }
    var r = e.getBoundingClientRect();
    if (!r.width) { return false; }
    T.x1 = r.left + Math.min(26, r.width * 0.12);
    T.y1 = r.top + sy + r.height / 2;
    return true;
  }
  /* the middle of the bundle at page height py: a slow swing across the page, starting at the card and ending at the button */
  function trailX(py) {
    var base = W * (0.5 + T.amp * Math.sin(TAU * (py - T.y0) / (2.4 * H) + T.ph));
    var x = lerp(T.x0, base, smoothstep((py - T.y0) / (0.8 * H)));
    return lerp(x, T.x1, smoothstep((py - (T.y1 - 0.9 * H)) / (0.9 * H)));
  }
  /* how wide the bundle is: it opens out of the card and gathers again into the button */
  function trailSpread(py) {
    return T.sp * smoothstep((py - T.y0) / (0.55 * H)) * (1 - smoothstep((py - (T.y1 - 0.8 * H)) / (0.75 * H)));
  }
  /* full at the top and with the button in the middle of the screen; between, faint while a section fills the screen and a little
     brighter where one section gives way to the next */
  function trailStrength(y) {
    var c = y + H * 0.5, b = 0, i, d;
    for (i = 0; i < T.cuts.length; i++) { d = Math.abs(c - T.cuts[i]) / (0.4 * H); if (d < 1) { b = Math.max(b, 1 - smoothstep(d)); } }
    var mid = TFLOOR * (0.75 + 0.55 * b);
    var ends = Math.max(1 - smoothstep(y / (0.9 * H)), 1 - smoothstep(Math.abs(c - T.y1) / (0.9 * H)));
    return mid + (1 - mid) * ends;
  }
  function trailAnchors() {
    if (T.endEl && Math.abs(T.y1 - sy - H / 2) < 2 * H) { trailEnd(); }
    Y0 = Math.max(-0.1 * H, T.y0 - sy);
    Y1 = Math.min(1.1 * H, T.y1 - sy);
    /* the knot wanders round the card at the top, then round the bundle in the middle of the screen */
    var mid = sy + H * 0.5, cx = trailX(mid), sp = Math.max(trailSpread(mid), T.sp * 0.4), b = smoothstep(sy / (0.8 * H)), c = T.card;
    var bx = { x: cx - sp, y: H * 0.28, w: sp * 2, h: H * 0.44 };
    L = { floor: null, box: { x: lerp(c.x, bx.x, b), y: lerp(c.y - sy, bx.y, b), w: lerp(c.w, bx.w, b), h: lerp(c.h, bx.h, b) } };
    link(T.y1 - sy > -80 && T.y1 - sy < H + 80);
  }
  /* the contact card lights up its email button while the trail's end is on screen */
  function link(on) {
    if (!TRAIL || on === T.linked) { return; }
    T.linked = on;
    var ct = doc.querySelector("#contact .contact");
    if (ct) { ct.classList.toggle("is-linked", on); }
  }
  function trailShape(s, t) {
    var span = Y1 - Y0, j, vy, py, sp, wave;
    for (j = 0; j < M; j++) {
      vy = Y0 + span * j / (M - 1);
      py = vy + sy;
      sp = trailSpread(py);
      wave = s.a1 * Math.sin(TAU * s.f1 * py / H + s.p1 - t * s.v1) + s.a2 * Math.sin(TAU * s.f2 * py / H + s.p2 - t * s.v2);
      s.rx[j] = trailX(py) + sp * (s.lane + 3.2 * wave); /* the waves grow and shrink with the bundle */
      s.ry[j] = vy;
    }
  }

  function makeStrands() {
    var c = (wide ? S.desktop : S.phone) || {};
    var n = clamp(Math.round(c.strands || (wide ? 46 : 26)), 2, 120), i, j, seed = 9137;
    function rnd() { seed = (seed * 48271) % 2147483647; return seed / 2147483647; }
    M = clamp(Math.round(c.points || (wide ? 60 : 40)), 8, 160);
    strands = [];
    for (i = 0; i < n; i++) {
      j = i / (n - 1);
      var s = {
        end: clamp(j + (rnd() - 0.5) * 0.06, 0, 1),                                       /* where it ends, top to bottom */
        pal: clamp(j + (rnd() - 0.5) * 0.35, 0, 1),                                       /* its colour: mint, through teal, to indigo */
        a1: 0.03 + rnd() * 0.05, f1: 0.6 + rnd() * 0.7, p1: rnd() * TAU, v1: 0.3 + rnd() * 0.45,  /* two waves of its own */
        a2: 0.01 + rnd() * 0.03, f2: 1.5 + rnd() * 1.4, p2: rnd() * TAU, v2: 0.55 + rnd() * 0.7,
        w: 0.6 + rnd() * 0.9,
        b: 0.2 + Math.pow(rnd(), 1.7) * 0.7,
        lane: rnd() - 0.5,                                                                /* its place inside the bundle */
        pk: rnd() * 1.3 - 0.25, pv: 0.09 + rnd() * 0.12, lab: false, la: 0,               /* its packet: place, speed, labeled */
        pr: rnd(), rank: 0                                                                /* which packets go first; how bright it is among the others */
      };
      ["rx", "ry", "ox", "oy", "vx", "vy", "x", "y"].forEach(function (key) { s[key] = new Float32Array(M); });
      strands.push(s);
    }
    if (lite) { halve(); }
    rank();
    verts = new Float32Array(strands.length * (2 * M + 2) * FLOATS);
  }
  function halve() { strands = strands.filter(function (s, i) { return i % 2 === 0; }); rank(); }
  /* the dimmest strands fade out first as the fan grows vague */
  function rank() {
    var o = strands.slice().sort(function (a, b) { return a.b - b.b; });
    o.forEach(function (s, i) { s.rank = o.length > 1 ? i / (o.length - 1) : 1; });
  }
  function shown01(s) { return smoothstep((s.rank - (0.6 * v - 0.06)) / 0.06); }

  /* ---------- physics ---------- */
  /* the rest shape: one shared source on the left, spreading to the strand's own end; the waves grow as it spreads */
  function shape(s, t) {
    if (TRAIL) { trailShape(s, t); return; }
    var to = L.top + s.end * (L.bot - L.top), j, u, f, from, wave, amp = L.amp * (1 - 0.4 * v);
    var src = L.src + L.amp * (0.007 * Math.sin(t * 0.37) + 0.004 * Math.sin(t * 0.83));
    var spread = Math.min(18, L.amp * 0.02);
    for (j = 0; j < M; j++) {
      u = j / (M - 1);
      f = wide ? smoothstep((u - L.u0) / L.ul) : smoothstep(u / 0.7);
      from = src + spread * (s.lane + 0.3 * Math.sin(u * 15 + s.p2 - t * 0.7));
      wave = s.a1 * Math.sin(TAU * s.f1 * u + s.p1 - t * s.v1) + s.a2 * Math.sin(TAU * s.f2 * u + s.p2 - t * s.v2);
      s.rx[j] = W * (-0.1 + 1.18 * u);
      s.ry[j] = from + (to - from) * f + wave * amp * f;
    }
  }
  /* a spring home, a Gaussian pull toward the attractor and a swirl around it; both ends stay pinned */
  function push(s, h, damp) {
    var j, ox, oy, dx, dy, g, vx, vy;
    for (j = 1; j < M - 1; j++) {
      ox = s.ox[j];
      oy = s.oy[j];
      dx = A.x - (s.rx[j] + ox);
      dy = A.y - (s.ry[j] + oy);
      g = Math.exp(-(dx * dx + dy * dy) * A.invR2) * A.s;
      vx = (s.vx[j] + (-9 * ox + g * (13 * dx - 2.6 * dy)) * h) * damp;
      vy = (s.vy[j] + (-9 * oy + g * (13 * dy + 2.6 * dx)) * h) * damp;
      s.vx[j] = vx;
      s.vy[j] = vy;
      s.ox[j] = ox + vx * h;
      s.oy[j] = oy + vy * h;
    }
  }
  /* one Laplacian pass over the displacement, so the rest shape itself is never flattened */
  function relax(s, along, across) {
    var px = s.ox[0], py = s.oy[0], j, cx, cy;
    for (j = 1; j < M - 1; j++) {
      cx = s.ox[j];
      cy = s.oy[j];
      s.ox[j] = cx + along * ((px + s.ox[j + 1]) / 2 - cx);
      s.oy[j] = cy + across * ((py + s.oy[j + 1]) / 2 - cy);
      px = cx;
      py = cy;
    }
  }
  function place(s) {
    var j, y, K = 18, fl = L.floor;
    for (j = 0; j < M; j++) {
      s.x[j] = s.rx[j] + s.ox[j];
      y = s.ry[j] + s.oy[j];
      if (fl !== null && y < fl + K) { y = fl + K * Math.exp((y - fl - K) / K); } /* a soft floor under the title (phones) */
      s.y[j] = y;
    }
  }
  /* the wandering path: around the edges of the anchor box (the ID card on home), so the knot peeks out from behind it */
  function wander(t) {
    var bx = L.box, a = t * 0.34 + 0.7 * Math.sin(t * 0.17) + 2.4, c = Math.cos(a), s = Math.sin(a), q = 1 + 0.1 * Math.sin(t * 0.53);
    return {
      x: clamp(bx.x + bx.w * (0.5 + 0.41 * q * (c < 0 ? -1 : 1) * Math.sqrt(Math.abs(c))), 0, W),
      y: clamp(bx.y + bx.h * (0.52 + 0.32 * q * (s < 0 ? -1 : 1) * Math.sqrt(Math.abs(s))), 0, H)
    };
  }
  function steer(dt, now) {
    var held = !dragging && now - ptr.at < 3500, to = held ? ptr : wander(time);
    var f = 1 - Math.exp(-(held ? 9 : 1.6) * dt), R = 0.22 * Math.min(W, H);
    A.x += (to.x - A.x) * f;
    A.y += (to.y - A.y) * f;
    A.s += ((held ? 1 : 0.55) * k - A.s) * (1 - Math.exp(-3 * dt)); /* the knot weakens with the strength */
    A.invR2 = 1 / (R * R);
  }
  /* each strand carries one packet. It is labeled by the knot or a pulse, and stays labeled to the end of its strand */
  /* on the trail the packet runs the whole length of the page, down from the card to the button, and can be labeled only on screen */
  function packetAt(s) {
    if (!TRAIL) { return s.pk * (M - 1); }
    var vy = T.y0 + s.pk * (T.y1 - T.y0) - sy, span = Y1 - Y0;
    return span > 2 && vy >= Y0 && vy <= Y1 ? (vy - Y0) / span * (M - 1) : -1;
  }
  function travel(s, dt) {
    s.pk += s.pv * dt * (TRAIL ? 1.25 * H / Math.max(H, T.y1 - T.y0) : 1);
    if (s.pk > 1.04) { s.pk = TRAIL ? -Math.random() * 0.12 : -0.04 - Math.random() * 0.3; s.lab = false; s.la = 0; }
    var f = !s.lab && s.pk > 0 && s.pk < 1 ? packetAt(s) : -1;
    if (f >= 0) {
      var j = Math.min(M - 2, Math.floor(f)), t = f - j;
      var x = s.x[j] + (s.x[j + 1] - s.x[j]) * t, y = s.y[j] + (s.y[j + 1] - s.y[j]) * t;
      var dx = x - A.x, dy = y - A.y, knot = 0.08 * Math.min(W, H) * clamp(A.s * 1.8, 0, 1);
      if (dx * dx + dy * dy < knot * knot || pulses.some(function (q) { return Math.abs(Math.sqrt((x - q.x) * (x - q.x) + (y - q.y) * (y - q.y)) - q.r) < q.band; })) { s.lab = true; }
    }
    if (s.lab && s.la < 1) { s.la = Math.min(1, s.la + dt * 8); }
  }
  function step(dt, now) {
    var damp = Math.exp(-4.2 * dt / 2), along = 1 - Math.pow(0.9, dt * 60), across = 1 - Math.pow(0.75, dt * 60), i, q, age;
    steer(dt, now);
    /* a click pulse: a ring moving out at 55% of the width a second, gone after about two seconds */
    for (i = pulses.length - 1; i >= 0; i--) {
      q = pulses[i];
      age = time - q.born;
      if (age >= 2) { pulses.splice(i, 1); continue; }
      q.r = 0.55 * W * age;
      q.band = Math.max(18, W * 0.018);
      q.power = Math.pow(1 - age / 2, 1.3);
    }
    strands.forEach(function (s) {
      shape(s, wt);
      push(s, dt / 2, damp);
      push(s, dt / 2, damp);
      relax(s, along, across);
      place(s);
      travel(s, dt);
    });
  }

  /* ---------- one triangle strip for all strands, joined by degenerate vertices ---------- */
  function build(live) {
    var out = verts, n = 0, knot = 0.07 * Math.min(W, H), invK = 1 / (knot * knot), i, j, m;
    var pk = k * smoothstep(k / 0.3); /* packets dim with the strength */
    /* a packet's glow: a short tail behind, a shorter head; in strand lengths, or on the trail in screen heights */
    var dLo = TRAIL ? -0.3 : -0.16, dHi = TRAIL ? 0.09 : 0.05, wTail = TRAIL ? 0.1 : 0.052, wHead = TRAIL ? 0.028 : 0.015;
    if (TRAIL && Y1 - Y0 < 2) { return 0; } /* none of the trail is on screen */
    for (i = 0; i < strands.length; i++) {
      var s = strands[i], alpha = shown01(s), pf = pk * smoothstep((s.pr - (0.6 * v - 0.05)) / 0.1); /* fewer packets as it grows vague */
      var pkY = T.y0 + s.pk * (T.y1 - T.y0);
      if (alpha < 0.01) { continue; }
      for (j = 0; j < M; j++) {
        var u = j / (M - 1), x = s.x[j], y = s.y[j], a = j ? j - 1 : 0, z = j < M - 1 ? j + 1 : j;
        var tx = s.x[z] - s.x[a], ty = s.y[z] - s.y[a], len = Math.sqrt(tx * tx + ty * ty) || 1, nx = -ty / len, ny = tx / len;
        var spreadOut, ends, d;
        if (TRAIL) { /* out of the card, into the button */
          var py = s.ry[j] + sy;
          spreadOut = smoothstep(trailSpread(py) / (T.sp * 0.5));
          ends = smoothstep((py - T.y0) / T.fade) * smoothstep((T.y1 - py) / 18 + 0.15);
          d = (py - pkY) / H;
        } else {
          spreadOut = wide ? smoothstep((u - L.u0) / (L.ul * 0.7)) : smoothstep(u / 0.5);
          ends = smoothstep(u / 0.08) * smoothstep((1 - u) / 0.12);
          d = u - s.pk;
        }
        var bright = s.b * (0.55 + 0.45 * spreadOut), lab = 0; /* a little dimmer where all of them lie together, so the bundle keeps its colour */
        if (live) {
          var dx = x - A.x, dy = y - A.y;
          bright += 1.5 * A.s * Math.exp(-(dx * dx + dy * dy) * invK);
          if (pf > 0.01 && d > dLo && d < dHi) {
            var w = d < 0 ? wTail : wHead, g = Math.exp(-(d * d) / (w * w)) * pf;
            bright += g * (0.55 + 0.75 * s.la);
            lab = g * (2 * s.la - 1); /* below zero: not yet labeled; above: labeled (mint at every strength) */
          }
          for (m = 0; m < pulses.length; m++) {
            var q = pulses[m], r = (Math.sqrt((x - q.x) * (x - q.x) + (y - q.y) * (y - q.y)) - q.r) / q.band;
            if (r * r < 6) { bright += 1.1 * q.power * Math.exp(-r * r); }
          }
        }
        bright *= alpha * ends;
        for (m = -1; m <= 1; m += 2) {
          var again = (j === 0 && m === -1) || (j === M - 1 && m === 1) ? 2 : 1; /* the first and last vertex twice */
          while (again--) {
            out[n++] = x; out[n++] = y; out[n++] = nx; out[n++] = ny; out[n++] = m; out[n++] = s.pal; out[n++] = bright; out[n++] = s.w; out[n++] = lab;
          }
        }
      }
    }
    return n / FLOATS;
  }

  /* ---------- WebGL: two additive passes (a wide faint glow, a bright core), then bloom where float targets exist ---------- */
  var LINE_VS = "attribute vec2 p;attribute vec2 n;attribute vec4 d;attribute float l;uniform vec2 size;uniform float scale;" +
    "varying float vSide;varying float vPal;varying float vBright;varying float vLab;" +
    "void main(){vec2 q=p+n*d.x*d.w*scale;vSide=d.x;vPal=d.y;vBright=d.z;vLab=l;gl_Position=vec4(q.x/size.x*2.0-1.0,1.0-q.y/size.y*2.0,0.0,1.0);}";
  var LINE_FS = "precision mediump float;uniform vec3 c0,c1,c2,tx,lc;uniform float gain,white,soft;" +
    "varying float vSide;varying float vPal;varying float vBright;varying float vLab;" +
    "void main(){float s2=vSide*vSide;vec3 c=vPal<0.5?mix(c0,c1,vPal*2.0):mix(c1,c2,vPal*2.0-1.0);" +
    "c=mix(c,tx,clamp(-vLab*1.5,0.0,1.0));c=mix(c,lc,clamp(vLab*1.5,0.0,1.0));c=mix(c,vec3(1.0),white*exp(-14.0*s2));" +
    "c*=exp(-2.6*soft*s2)*vBright*gain;gl_FragColor=vec4(c,max(c.r,max(c.g,c.b)));}"; /* premultiplied: alpha is the brightest channel */
  var QUAD_VS = "attribute vec2 p;varying vec2 uv;void main(){uv=p*0.5+0.5;gl_Position=vec4(p,0.0,1.0);}";
  var HEAD = "precision mediump float;uniform mediump sampler2D tex;uniform vec2 px;varying vec2 uv;";
  var DOWN_FS = HEAD + "void main(){gl_FragColor=0.25*(texture2D(tex,uv-px)+texture2D(tex,uv+px)+texture2D(tex,uv+vec2(px.x,-px.y))+texture2D(tex,uv+vec2(-px.x,px.y)));}"; /* box */
  var UP_FS = HEAD + "void main(){vec4 s=texture2D(tex,uv)*4.0;" + /* tent */
    "s+=(texture2D(tex,uv+vec2(px.x,0.0))+texture2D(tex,uv-vec2(px.x,0.0))+texture2D(tex,uv+vec2(0.0,px.y))+texture2D(tex,uv-vec2(0.0,px.y)))*2.0;" +
    "s+=texture2D(tex,uv-px)+texture2D(tex,uv+px)+texture2D(tex,uv+vec2(px.x,-px.y))+texture2D(tex,uv+vec2(-px.x,px.y));gl_FragColor=s/16.0;}";
  /* the halo widens as the strands grow vague: it mixes in the next, wider bloom level */
  var OUT_FS = "precision mediump float;uniform mediump sampler2D tex;uniform mediump sampler2D halo;uniform mediump sampler2D halo2;uniform float amount,wider,ink;varying vec2 uv;" +
    "void main(){vec3 x=texture2D(tex,uv).rgb+mix(texture2D(halo,uv).rgb,texture2D(halo2,uv).rgb*1.6,wider)*amount;vec3 c=pow(1.0-exp(-1.25*x),vec3(1.0/2.2));" +
    "c=clamp(c+(fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(0.06711056,0.00583715))))-0.5)/255.0,0.0,1.0);" +
    "float a=max(c.r,max(c.g,c.b));" +
    /* light theme: the same picture as coloured ink. Where a strand shines on the dark page it covers more on the light one */
    "if(ink>0.0){float q=min(1.0,a*1.1)*ink;gl_FragColor=vec4(pow(c/max(a,0.001),vec3(2.4))*0.8*q,q);return;}" +
    "gl_FragColor=vec4(min(c,vec3(a)),a);}";

  function program(vs, fs, attribs) {
    var p = gl.createProgram(), u = {}, i, n;
    [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]].forEach(function (x) {
      var sh = gl.createShader(x[0]);
      gl.shaderSource(sh, x[1]);
      gl.compileShader(sh);
      gl.attachShader(p, sh);
    });
    attribs.forEach(function (a, i2) { gl.bindAttribLocation(p, i2, a); });
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) { throw new Error("strands: shader failed"); }
    n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS);
    for (i = 0; i < n; i++) { var name = gl.getActiveUniform(p, i).name; u[name] = gl.getUniformLocation(p, name); }
    return { p: p, u: u };
  }
  function setupGL() {
    var opt = { alpha: true, premultipliedAlpha: true, antialias: false, depth: false, stencil: false };
    try {
      var two = canvas.getContext("webgl2", opt);
      gl = two || canvas.getContext("webgl", opt);
      if (!gl) { return false; }
      G = {
        line: program(LINE_VS, LINE_FS, ["p", "n", "d", "l"]),
        lines: gl.createBuffer(), quad: gl.createBuffer(), scene: null, mips: [],
        bloom: !!(two && (gl.getExtension("EXT_color_buffer_float") || gl.getExtension("EXT_color_buffer_half_float")))
      };
      if (G.bloom) {
        G.down = program(QUAD_VS, DOWN_FS, ["p"]);
        G.up = program(QUAD_VS, UP_FS, ["p"]);
        G.out = program(QUAD_VS, OUT_FS, ["p"]);
      }
      gl.bindBuffer(gl.ARRAY_BUFFER, G.quad);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
      return true;
    } catch (e) { gl = null; return false; }
  }
  function target(w, h) {
    var t = { w: w, h: h, tex: gl.createTexture(), fbo: gl.createFramebuffer() };
    gl.bindTexture(gl.TEXTURE_2D, t.tex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, w, h, 0, gl.RGBA, gl.HALF_FLOAT, null);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.bindFramebuffer(gl.FRAMEBUFFER, t.fbo);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t.tex, 0);
    t.ok = gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE;
    return t;
  }
  function dropTargets() {
    [G.scene].concat(G.mips).forEach(function (t) { if (t) { gl.deleteTexture(t.tex); gl.deleteFramebuffer(t.fbo); } });
    G.scene = null;
    G.mips = [];
  }
  /* the half-float scene and six bloom levels, the first at half size */
  function makeTargets() {
    dropTargets();
    if (!G.bloom) { return; }
    var w = canvas.width, h = canvas.height, i;
    G.scene = target(w, h);
    for (i = 0; i < 6; i++) {
      w = Math.max(1, w >> 1);
      h = Math.max(1, h >> 1);
      G.mips.push(target(w, h));
    }
    if (!G.scene.ok) { G.bloom = false; dropTargets(); }
  }
  function pass(prog, src, dst) {
    gl.bindFramebuffer(gl.FRAMEBUFFER, dst ? dst.fbo : null);
    gl.viewport(0, 0, dst ? dst.w : canvas.width, dst ? dst.h : canvas.height);
    gl.useProgram(prog.p);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, src.tex);
    gl.uniform1i(prog.u.tex, 0);
    if (prog.u.px) { gl.uniform2f(prog.u.px, 1 / src.w, 1 / src.h); }
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
  function render(count) {
    var Ln = G.line, i, wid = 1 + 0.8 * v;
    function set(u, c) { /* bloom adds light in linear space; drawing straight to the canvas uses the colours as they are */
      if (G.bloom) { gl.uniform3f(u, Math.pow(c[0], 2.2), Math.pow(c[1], 2.2), Math.pow(c[2], 2.2)); } else { gl.uniform3f(u, c[0], c[1], c[2]); }
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER, G.bloom ? G.scene.fbo : null);
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    if (count < 4 || k <= 0.001) { if (G.bloom) { gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.clear(gl.COLOR_BUFFER_BIT); } return; }
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, light && !G.bloom ? gl.ONE_MINUS_SRC_ALPHA : gl.ONE);
    gl.useProgram(Ln.p);
    gl.bindBuffer(gl.ARRAY_BUFFER, G.lines);
    gl.bufferData(gl.ARRAY_BUFFER, verts.subarray(0, count * FLOATS), gl.DYNAMIC_DRAW);
    [[2, 0], [2, 2], [4, 4], [1, 8]].forEach(function (a, n) {
      gl.enableVertexAttribArray(n);
      gl.vertexAttribPointer(n, a[0], gl.FLOAT, false, FLOATS * 4, a[1] * 4);
    });
    gl.uniform2f(Ln.u.size, W, H);
    set(Ln.u.c0, PAL[0]); set(Ln.u.c1, PAL[1]); set(Ln.u.c2, PAL[2]);
    set(Ln.u.tx, mix([0, 0, 0], TEXT, 0.85)); /* an unlabeled packet: a dim warm white */
    set(Ln.u.lc, PAL[0]);                    /* a labeled one: mint */
    /* the wide glow: gain × k, and up to 1.5× wider; the bright core: gain × k², so the crisp threads go first */
    gl.uniform1f(Ln.u.scale, 5 * (1 + 0.5 * v) * wid); gl.uniform1f(Ln.u.gain, 0.035 * k); gl.uniform1f(Ln.u.white, 0); gl.uniform1f(Ln.u.soft, 1);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, count);
    gl.uniform1f(Ln.u.scale, 1.2 * wid); gl.uniform1f(Ln.u.gain, 0.75 * k * k); gl.uniform1f(Ln.u.white, light ? 0 : 0.14 * k); gl.uniform1f(Ln.u.soft, 1 - 0.55 * v);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, count);
    if (!G.bloom) { return; }

    for (i = 1; i < 4; i++) { gl.disableVertexAttribArray(i); }
    gl.bindBuffer(gl.ARRAY_BUFFER, G.quad);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.disable(gl.BLEND);
    for (i = 0; i < 6; i++) { pass(G.down, i ? G.mips[i - 1] : G.scene, G.mips[i]); }
    gl.enable(gl.BLEND);
    for (i = 5; i > 0; i--) { pass(G.up, G.mips[i], G.mips[i - 1]); }
    gl.disable(gl.BLEND);
    gl.useProgram(G.out.p);
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, G.mips[0].tex);
    gl.uniform1i(G.out.u.halo, 1);
    gl.activeTexture(gl.TEXTURE2);
    gl.bindTexture(gl.TEXTURE_2D, G.mips[1].tex);
    gl.uniform1i(G.out.u.halo2, 2);
    gl.uniform1f(G.out.u.amount, 0.12 * (1 - 0.5 * v)); /* bloom: a larger radius, a lower strength */
    gl.uniform1f(G.out.u.wider, v);
    gl.uniform1f(G.out.u.ink, light ? 0.4 + 0.6 * k : 0); /* ink steps back further than light does where it passes behind text */
    pass(G.out, G.scene, null);
    gl.activeTexture(gl.TEXTURE2);
    gl.bindTexture(gl.TEXTURE_2D, null);
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, null);
  }

  /* ---------- without WebGL: the same rest shapes on a 2D canvas, with the same fade ---------- */
  function draw2D() {
    var c = canvas.getContext("2d");
    if (!c) { return; }
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    c.clearRect(0, 0, W, H);
    if (k <= 0.001 || (TRAIL && Y1 - Y0 < 2)) { return; }
    c.globalCompositeOperation = light ? "source-over" : "lighter";
    strands.forEach(function (s) {
      var al = shown01(s);
      if (al < 0.01) { return; }
      var col = s.pal < 0.5 ? mix(PAL[0], PAL[1], s.pal * 2) : mix(PAL[1], PAL[2], s.pal * 2 - 1), j;
      function rgba(a) { return "rgba(" + Math.round(col[0] * 255) + "," + Math.round(col[1] * 255) + "," + Math.round(col[2] * 255) + "," + a.toFixed(3) + ")"; }
      var a = (0.18 + s.b * 0.45) * al * (0.35 * k + 0.65 * k * k), g;
      if (TRAIL) { /* the trail's ends are behind the card and the button */
        c.strokeStyle = rgba(a * 0.85);
      } else {
        g = c.createLinearGradient(s.x[0], 0, s.x[M - 1], 0);
        g.addColorStop(0, rgba(0));
        g.addColorStop(0.09, rgba(a * 0.65));
        g.addColorStop(0.6, rgba(a));
        g.addColorStop(0.86, rgba(a));
        g.addColorStop(1, rgba(0));
        c.strokeStyle = g;
      }
      c.lineWidth = s.w * (1 + 0.8 * v);
      c.shadowColor = rgba(Math.min(1, a * 1.4));
      c.shadowBlur = 6 * (1 + 1.5 * v) * dpr;
      c.beginPath();
      c.moveTo(s.x[0], s.y[0]);
      for (j = 1; j < M; j++) { c.lineTo(s.x[j], s.y[j]); }
      c.stroke();
    });
  }

  /* ---------- drawing and the loop ---------- */
  function reveal() { /* fades in over 0.8s (css/style.css); on home, with the scrim behind the hero text */
    if (!shown) { shown = true; canvas.classList.add("is-on"); if (hx) { hx.classList.add("has-strands"); } }
  }
  function drawStill() {
    if (!W || !H || !P) { return; }
    anchors();
    strands.forEach(function (s) { shape(s, 0); place(s); });
    if (gl) { render(build(false)); } else { draw2D(); }
    kDrawn = k;
    reveal();
  }
  /* the strands move only after the visitor's first input (or a scroll past 50 px); until then they hold their first frame, still */
  var woke = false;
  function moving() { return woke && !still && !!gl; }
  /* the strands freeze while another 3D scene is on screen and they are at the floor; on the story page they stop once faded out */
  function frozen() { return (others > 0 && low()) || (STORY && k <= 0.001); }
  function active() { return moving() && built && !doc.hidden && !frozen(); }
  function frame(now) {
    raf = 0;
    if (!active()) { return; }
    var ms = last ? now - last : 0, dt = Math.min(ms || 16.7, 50) / 1000;
    last = now;
    raf = requestAnimationFrame(frame);
    /* the trail eases to the strength of where the visitor is (about a third of a second) */
    if (TRAIL && Math.abs(kT - k) > 0.001) { setK(k + (kT - k) * (1 - Math.exp(-dt / 0.3))); }
    /* on a slow device, at the floor with the pointer at rest, the physics runs at 30 fps; never while the trail scrolls with the page */
    if (lite && low() && now - ptr.at > 1500 && !(TRAIL && now - scrollAt < 400)) {
      acc += dt;
      if (acc < 1 / 30 - 0.004) { return; }
      dt = Math.min(acc, 0.05);
      acc = 0;
    } else { acc = 0; }
    time += dt;
    wt += dt * (1 - 0.4 * v); /* calmer waves as it grows vague */
    keepPace(ms);
    anchors();
    step(dt, now);
    render(build(true));
    reveal();
  }
  function kick() {
    if (!raf && active()) { last = 0; pace.skip = 30; pace.sum = pace.n = 0; raf = requestAnimationFrame(frame); }
  }
  function halt() { if (raf) { cancelAnimationFrame(raf); raf = 0; } }
  /* a slow device (frames averaging over 20 ms for 3 s): half as many strands and no bloom */
  function keepPace(ms) {
    if (lite || !ms || ms > 250) { return; }
    if (pace.skip > 0) { pace.skip--; return; }
    pace.sum += ms;
    pace.n++;
    if (pace.sum < 3000) { return; }
    if (pace.sum / pace.n > 20) {
      lite = true;
      halve();
      if (gl) { dropTargets(); G.bloom = false; }
    }
    pace.sum = pace.n = 0;
  }
  /* measures again and sizes the canvas whenever the page or the window changes */
  function layout() {
    var was = wide;
    setScroll();
    measure();
    if (!W || !H) { return; }
    if (TRAIL) { setScroll(); } /* its strength depends on where the sections are */
    if (!strands.length || was !== wide) { makeStrands(); }
    dpr = Math.min(window.devicePixelRatio || 1, 1.25);
    var w = Math.round(W * dpr), h = Math.round(H * dpr);
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
      if (gl) { makeTargets(); }
    }
    built = true;
    if (!moving()) { drawStill(); } else if (active()) { anchors(); step(0, performance.now()); render(build(true)); reveal(); kick(); } else if (STORY && k <= 0.001 && gl) { render(0); }
  }
  /* a canvas that has had a WebGL context cannot draw in 2D: swap in a clean one */
  function freshCanvas() {
    var c = canvas.cloneNode(false);
    canvas.parentNode.replaceChild(c, canvas);
    canvas = c;
  }
  var stillPend = 0;
  function onScroll() {
    var wasFrozen = frozen();
    scrollAt = performance.now();
    setScroll();
    if (!built) { return; }
    if (!moving()) {
      /* the trail scrolls with the page, so a still trail is drawn again at every scroll (once a frame) */
      if (TRAIL) { if (!stillPend) { stillPend = requestAnimationFrame(function () { stillPend = 0; drawStill(); }); } return; }
      if (Math.abs(k - kDrawn) > 0.05 || (kDrawn > 0 && k <= 0.001) || (k > 0.001 && kDrawn <= 0.001)) { drawStill(); }
      return;
    }
    if (frozen() && !wasFrozen && STORY && gl) { render(0); } /* faded out on the story page: clear and stop */
    kick();
  }

  /* ---------- pointer: passive listeners on the window only, so a swipe always scrolls the page ---------- */
  function listen() {
    var down = null;
    window.addEventListener("pointermove", function (e) { ptr.x = e.clientX; ptr.y = e.clientY; ptr.at = performance.now(); }, { passive: true });
    window.addEventListener("pointerdown", function (e) {
      /* js/lanyard.js calls preventDefault only when a press takes hold of the card. While it is held, the knot wanders */
      var grabbed = e.defaultPrevented && !!(e.target.closest && e.target.closest(".ly-view"));
      if (grabbed) { dragging = true; }
      down = { x: e.clientX, y: e.clientY, card: grabbed };
    }, { passive: true });
    function release() { dragging = false; }
    window.addEventListener("pointerup", release, { passive: true });
    window.addEventListener("pointercancel", release, { passive: true });
    /* a click on empty space sends a pulse; links, buttons, inputs, the ID card and every other canvas keep their own job */
    window.addEventListener("click", function (e) {
      var d = down, t = e.target;
      down = null;
      if (!d || d.card || k <= 0.5 || !t.closest || t.closest("a,button,input,select,textarea,label,summary,dialog,canvas,.ly-view,.ly-ui,.hx-card,.st-stage")) { return; }
      if (Math.abs(e.clientX - d.x) + Math.abs(e.clientY - d.y) > 12 || String(window.getSelection())) { return; }
      pulses.push({ x: e.clientX, y: e.clientY, born: time, r: 0, band: 18, power: 1 });
      if (pulses.length > 4) { pulses.shift(); }
    }, { passive: true });
  }
  /* the other 3D scenes: the ID card and the story stage */
  function watchOthers() {
    if (!("IntersectionObserver" in window)) { return; }
    var seen = [], io = new IntersectionObserver(function (en) {
      en.forEach(function (x) {
        var i = seen.indexOf(x.target);
        if (x.isIntersecting && i < 0) { seen.push(x.target); } else if (!x.isIntersecting && i >= 0) { seen.splice(i, 1); }
      });
      others = seen.length;
      kick();
    });
    function look() { [".ly-view", ".st-stage"].forEach(function (sel) { [].forEach.call(doc.querySelectorAll(sel), function (e) { if (!e.__strandsSeen) { e.__strandsSeen = true; io.observe(e); } }); }); }
    look();
    new MutationObserver(look).observe(body, { childList: true, subtree: true });
  }

  function init() {
    readColours();
    setScroll();
    if (!setupGL()) { freshCanvas(); }
    if (gl) {
      canvas.addEventListener("webglcontextlost", function (e) {
        e.preventDefault();
        halt();
        gl = null;
        freshCanvas();
        layout();
      });
    }
    layout();
    if (L) { var w = wander(0); A.x = w.x; A.y = w.y; }

    /* on the dark page the strands are light, on the light page coloured ink: new colours, then drawn again at once */
    new MutationObserver(function () { readColours(); if (gl && moving() && built && W && H) { anchors(); step(0, performance.now()); render(build(true)); } else { drawStill(); } kick(); }).observe(root, { attributes: true, attributeFilter: ["data-theme"] });

    /* the anchors move when the page reflows (fonts, the work page's views, the ID card dropping in) */
    var pend = 0;
    function relayout() { if (!pend) { pend = requestAnimationFrame(function () { pend = 0; layout(); }); } }
    if ("ResizeObserver" in window) {
      var ro = new ResizeObserver(relayout);
      [canvas, body, hx, hx && hx.querySelector(".hx-main"), hx && hx.querySelector(".hx-fig")].forEach(function (e) { if (e) { ro.observe(e); } });
    }
    window.addEventListener("resize", relayout);
    window.addEventListener("hashchange", relayout);
    var fig = hx && hx.querySelector(".hx-fig");
    if (fig) { new MutationObserver(relayout).observe(fig, { childList: true }); } /* the framed portrait took the card's place */
    window.addEventListener("scroll", onScroll, { passive: true });

    if (still || !gl) { return; }
    firstInput(function () {
      woke = true;
      listen();
      watchOthers();
      doc.addEventListener("visibilitychange", function () { if (doc.hidden) { halt(); } else { kick(); } });
      layout();
    });
  }
  /* calls fn once, on the first wheel, pointer move, press, touch or key, or once the page is scrolled past 50 px */
  function firstInput(fn) {
    var done = false, ev = ["wheel", "pointermove", "pointerdown", "touchstart", "keydown"], opt = { capture: true, passive: true };
    function go() {
      if (done) { return; }
      done = true;
      ev.forEach(function (n) { window.removeEventListener(n, go, opt); });
      window.removeEventListener("scroll", sc, opt);
      fn();
    }
    function sc() { if ((window.pageYOffset || root.scrollTop) > 50) { go(); } }
    ev.forEach(function (n) { window.addEventListener(n, go, opt); });
    window.addEventListener("scroll", sc, opt);
    sc();
  }

  /* ---------- start: one still frame after the page has loaded and gone idle (on home, sooner if the ID card is up), so the strands never
     delay the page; they start to move on the first input (see firstInput). ---------- */
  var started = false, watch = null;
  function begin() {
    if (started) { return; }
    started = true;
    if (watch) { watch.disconnect(); }
    init();
  }
  function whenIdle() {
    setTimeout(function () {
      if (window.requestIdleCallback) { window.requestIdleCallback(begin, { timeout: 600 }); } else { begin(); }
    }, page === "home" ? 600 : 200);
  }
  var cardBox = hx && hx.querySelector(".hx-fig");
  if (cardBox && hx.querySelector(".ly")) {
    watch = new MutationObserver(function () {
      var ly = hx.querySelector(".ly");
      if (!ly || ly.classList.contains("is-3d")) { requestAnimationFrame(begin); }
    });
    watch.observe(cardBox, { subtree: true, childList: true, attributes: true, attributeFilter: ["class"] });
  }
  if (doc.readyState === "complete") { whenIdle(); } else { window.addEventListener("load", whenIdle); }
})();
