/* The moving sections of the home page: Results, About, How I keep quality high, Contact.
   js/main.js builds every section from js/content.js; this file only moves what is there. Loaded on the home page only, after
   js/main.js. Its one global is window.SanjidMotion (main.js leaves the count-up on it as SanjidMotion.kit).

   How it works: one scroll loop (one passive scroll and resize listener, at most one requestAnimationFrame at a time). Each section is
   a scene { el, init(), measure(), progress(rect), update(p, rect, now) }. A scene is set up the first time it comes within 300 px
   of the screen, and only scenes near the screen compute anything. Every scroll-driven state is a function of the scroll position, so
   scrolling back gives back every earlier state exactly. A tiny tween helper runs the few one-shot effects. Reduced motion: every
   scene is drawn in its finished, still state. Off screen and in hidden tabs, nothing runs. */
(function () {
  "use strict";
  var doc = document, root = doc.documentElement;
  var M = window.SanjidMotion = window.SanjidMotion || {};
  var kit = M.kit || {}; /* js/main.js leaves it before this file runs */
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var $ = function (s, el) { return (el || doc).querySelector(s); };
  var $$ = function (s, el) { return [].slice.call((el || doc).querySelectorAll(s)); };
  if (doc.body.getAttribute("data-page") !== "home") { return; }

  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function sm(t) { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); }
  function navH() { return parseFloat(window.getComputedStyle(root).getPropertyValue("--nav-h")) || 68; }
  var vh = window.innerHeight, vw = window.innerWidth;

  /* ---------- tween helper: start time, duration, ease, update, done ---------- */
  function bezier(x1, y1, x2, y2) { /* css cubic-bezier(), solved for x */
    function at(a, b, t) { return ((1 - 3 * b + 3 * a) * t + (3 * b - 6 * a)) * t * t + 3 * a * t; }
    function slope(a, b, t) { return 3 * (1 - 3 * b + 3 * a) * t * t + 2 * (3 * b - 6 * a) * t + 3 * a; }
    return function (x) {
      if (x <= 0 || x >= 1) { return clamp(x, 0, 1); }
      var t = x, i, d;
      for (i = 0; i < 8; i++) { d = at(x1, x2, t) - x; if (Math.abs(d) < 1e-5) { break; } t -= d / (slope(x1, x2, t) || 1e-6); }
      return at(y1, y2, clamp(t, 0, 1));
    };
  }
  var EASE = bezier(0.2, 0.75, 0.2, 1); /* the site's --ease */
  var tweens = [];
  function tween(o) {
    var t = { t0: 0, dur: Math.max(1, o.dur || 400), ease: o.ease || EASE, update: o.update, done: o.done, dead: false };
    tweens.push(t);
    wake();
    return { stop: function () { t.dead = true; } };
  }

  /* ---------- the loop ---------- */
  var scenes = [], raf = 0;
  function wake() { if (!raf && !doc.hidden) { raf = requestAnimationFrame(frame); } }
  function frame(now) {
    raf = 0;
    var more = false;
    tweens = tweens.filter(function (t) {
      if (t.dead) { return false; }
      if (!t.t0) { t.t0 = now; }
      var k = clamp((now - t.t0) / t.dur, 0, 1);
      t.update(t.ease(k));
      if (k >= 1) { if (t.done) { t.done(); } return false; }
      more = true;
      return true;
    });
    scenes.forEach(function (s) {
      if (!s.ready || !s.near || !s.update) { return; }
      var r = s.el.getBoundingClientRect();
      if (s.update(s.progress ? s.progress(r) : 0, r, now) === true) { more = true; }
    });
    if (more) { wake(); }
  }
  function measureAll() {
    vh = window.innerHeight;
    vw = window.innerWidth;
    scenes.forEach(function (s) { if (s.ready && s.measure) { s.measure(); } });
    wake();
  }
  var io = "IntersectionObserver" in window ? new IntersectionObserver(function (en) {
    en.forEach(function (e) {
      var s = e.target.__scene;
      if (!s) { return; }
      s.near = e.isIntersecting;
      if (s.near && !s.ready) {
        s.ready = true;
        if (s.init) { s.init(); }
        if (s.measure) { s.measure(); }
      }
      if (s.onNear) { s.onNear(s.near); }
    });
    wake();
  }, { rootMargin: "300px 0px" }) : null;
  function add(s) {
    if (!s || !s.el) { return; }
    scenes.push(s);
    s.el.__scene = s;
    if (io) { io.observe(s.el); } else { s.near = s.ready = true; if (s.init) { s.init(); } if (s.measure) { s.measure(); } }
  }
  window.addEventListener("scroll", wake, { passive: true });
  window.addEventListener("resize", measureAll, { passive: true });
  doc.addEventListener("visibilitychange", function () { if (!doc.hidden) { wake(); } });
  if (doc.fonts && doc.fonts.ready) { doc.fonts.ready.then(measureAll); } /* text sizes settle when the fonts arrive */

  M.add = add;
  M.tween = tween;
  M.wake = wake;

  /* ---------- 02 · Results: a staircase that lands on one baseline ----------
     Column i stands lifted by min(10 + i·step, rowBottom − middle of the screen), floored at 0, so the columns rest on rising rungs
     and fall as the bottom of the row rises to the middle of the screen, the tallest first. step is 120 px, or less where the top rung
     would come closer than 40 px to the heading. A column's figure counts up once, when it lands. */
  function results() {
    var row = $("#impact .rs");
    if (!row) { return null; }
    var head = $("#impact .shead"), cols = $$(".rs-col", row), ins = cols.map(function (c) { return $(".rs-in", c); }), figs = ins.map(function (i) { return $(".rs-v", i); });
    var n = cols.length, START = 10, step = 0, on = false, lifts = [], landed = false, armed = false;
    var NUM = /^(\D*)([\d,]+)(\D*)$/;
    function stair() { return !reduce && n <= 5 && vw >= 760; }
    function land(count) {
      landed = true;
      figs.forEach(function (f) {
        f.classList.remove("is-wait");
        if (count && kit.countUp && NUM.test(f.getAttribute("data-v"))) { kit.countUp(f); } else { f.textContent = f.getAttribute("data-v"); }
      });
    }
    return {
      el: row,
      init: function () {
        if (reduce) { land(false); return; }
        /* until they land, the figures wait at zero (numbers) or out of sight (words) */
        var r = row.getBoundingClientRect();
        if (r.bottom - window.innerHeight / 2 <= 0) { land(false); return; }
        armed = true;
        figs.forEach(function (f) {
          var m = NUM.exec(f.getAttribute("data-v") || "");
          if (m) { f.textContent = m[1] + "0" + m[3]; } else { f.classList.add("is-wait"); }
        });
      },
      measure: function () {
        on = stair();
        row.classList.toggle("rs--stair", on);
        lifts = [];
        if (!on) { ins.forEach(function (i) { i.style.transform = ""; }); return; }
        /* the room above each column: its content at rest, up to 40 px under the heading */
        var hb = head ? head.offsetTop + head.offsetHeight : row.offsetTop - 200, lim = 120;
        cols.forEach(function (c, i) {
          if (!i) { return; }
          var top = row.offsetTop + c.offsetTop + c.offsetHeight - ins[i].offsetHeight;
          lim = Math.min(lim, (top - (hb + 40) - START) / i);
        });
        step = Math.max(0, lim);
      },
      progress: function (r) { return r.bottom - vh / 2; },
      update: function (d) {
        var i, lift;
        for (i = 0; i < n; i++) {
          lift = on ? Math.max(0, Math.min(START + i * step, d)) : 0;
          if (lifts[i] !== lift) { lifts[i] = lift; ins[i].style.transform = lift ? "translate3d(0," + (-lift).toFixed(1) + "px,0)" : ""; }
        }
        if (armed && !landed && d <= 0) { land(true); }
      }
    };
  }

  /* ---------- 04 · About: the lead lights up word by word ----------
     From the paragraph's top at 85% of the screen to 30%; scrolling back dims the words again */
  function about() {
    var p = $("#about .lead"), words = p ? $$(".lead-w", p) : [], lit = -1;
    if (!words.length) { return null; }
    return {
      el: p,
      init: function () { if (!reduce) { p.classList.add("is-armed"); } },
      progress: function (r) { return clamp((vh * 0.85 - r.top) / (vh * 0.55), 0, 1); },
      update: function (k) {
        if (reduce) { return; }
        var n = Math.round(k * words.length);
        if (n === lit) { return; }
        words.forEach(function (w, i) { w.classList.toggle("on", i < n); });
        lit = n;
      }
    };
  }

  /* ---------- 06 · How I keep quality high: one labeled item taken apart ----------
     p runs from 0 to 1 while the stage is pinned. 0–0.15: the layers lie together and lift a little. 0.15–0.75: they separate one at a
     time from the top down (step I lies on top, the data at the bottom: see processH in js/main.js), along the stack's own z axis, up
     to 70 px apart; each step's callout line draws out, its text rises in and its layer gets a mint edge. 0.75–1: the stack turns a few
     degrees toward the viewer. Below 900 px a caption card shows the current step instead of callout lines. Reduced motion or no 3D:
     the stack is shown taken apart, still, with the list beside it. */
  function process() {
    var sec = $("#process.ax");
    if (!sec || !$(".ax-stack", sec)) { return null; }
    var stage = $(".ax-stage", sec), inner = $(".ax-in", sec), view = $(".ax-view", sec), fit = $(".ax-fit", sec), stack = $(".ax-stack", sec);
    var layers = $$(".ax-layer", sec), head = $(".ax-head", sec), foot = $(".ax-foot", sec), meter = $(".ax-meter i", sec);
    var cos = $$(".ax-co", sec).map(function (c) {
      var l = +c.getAttribute("data-l");
      return { el: c, l: l, side: c.getAttribute("data-side"), step: c.classList.contains("ax-co--data") ? -1 : $$(".ax-steps .ax-co", sec).indexOf(c), ln: $('.ax-ln[data-l="' + l + '"]', sec), pin: $(".ax-pin", layers[l]), h: 0, y: 0, on: false };
    });
    var mode = "", s = 1, CO_W = 250, shown = -2, cur = -2, still = reduce || !(window.CSS && CSS.supports && CSS.supports("transform-style", "preserve-3d"));
    function gaps(p) { /* how far each step's gap is open, 0 to 1, in step order: step n's gap lies under its layer (5 - n) */
      var seg = clamp((p - 0.15) / 0.6, 0, 1) * 5, g = [], j;
      for (j = 0; j < 5; j++) { g.push(sm(seg - j)); }
      return g;
    }
    function pose(p) {
      var g = gaps(p), lift = sm(p / 0.15) * 14, q = sm((p - 0.75) / 0.25), z = [0], i, last = layers.length - 1;
      for (i = 1; i < layers.length; i++) { z.push(z[i - 1] + 70 * (g[last - i] || 0)); } /* the gap under layer i is step (last - i)'s */
      var top = z[last];
      layers.forEach(function (el, k) {
        var extra = k === last ? 10 * q : 0; /* the top layer settles a little higher */
        el.style.transform = "translate3d(0,0," + (lift + z[k] - top / 2 + extra).toFixed(2) + "px)";
        el.classList.toggle("is-on", (k ? g[last - k] : g[0]) > 0.5); /* the data lights up with step I */
      });
      stack.style.transform = "scale(var(--s)) rotateX(" + (58 - 6 * q).toFixed(2) + "deg) rotateZ(" + (-38 + 5 * q).toFixed(2) + "deg)";
      return g;
    }
    /* the layout (pinned, caption or still) depends on the width alone, so it is set as soon as the section is built, before it comes
       near the screen: a fast scroll never sees it change on screen */
    function setMode() {
      mode = still ? "still" : window.innerWidth < 900 ? "cap" : "pin";
      sec.classList.toggle("ax--still", mode === "still");
      sec.classList.toggle("ax--cap", mode === "cap");
    }
    setMode();
    function measure() {
      setMode();
      var W = inner.clientWidth, H = stage.clientHeight, hh = head.offsetHeight, fh = foot.offsetHeight;
      if (mode === "pin") { s = Math.min((W - 2 * (CO_W + 56)) / 640, (H - hh - fh - 56) / 640); }
      else if (mode === "cap") { s = Math.min(W / 640, (H * 0.5 - hh * 0.4) / 620); }
      else { s = Math.min(W / 680, 0.9); }
      s = clamp(s, 0.3, 1.15);
      view.style.setProperty("--s", s.toFixed(4));
      cos.forEach(function (c) { c.h = c.el.offsetHeight; });
      if (mode === "still") { pose(1); }
    }
    /* callouts beside the stack, each joined by a fine line to the anchor on its layer; read everything, then write */
    function place(curStep) {
      var ir = inner.getBoundingClientRect(), fr = fit.getBoundingClientRect(), hb = head.offsetTop + head.offsetHeight + 16, fb = foot.offsetTop - 12;
      var sides = { l: [], r: [] };
      cos.forEach(function (c) {
        var pr = c.pin.getBoundingClientRect();
        c.ax = pr.left + pr.width / 2 - ir.left;
        c.ay = pr.top + pr.height / 2 - ir.top;
        c.y = c.ay - 14;
        c.x = c.side === "r" ? Math.min(fr.right - ir.left + 36, ir.width - CO_W) : Math.max(fr.left - ir.left - 36 - CO_W, 0);
        sides[c.side].push(c);
      });
      ["l", "r"].forEach(function (k) { /* no two callouts on one side overlap, and they stay between the heading and the footer */
        var list = sides[k].sort(function (a, b) { return a.y - b.y; }), i, over;
        for (i = 0; i < list.length; i++) { list[i].y = Math.max(list[i].y, i ? list[i - 1].y + list[i - 1].h + 14 : hb); }
        over = list.length ? list[list.length - 1].y + list[list.length - 1].h - fb : 0;
        if (over > 0) { for (i = list.length - 1; i >= 0; i--) { list[i].y -= over; if (i && list[i].y < list[i - 1].y + list[i - 1].h + 14) { over = list[i - 1].y + list[i - 1].h + 14 - list[i].y; } else { break; } } }
      });
      cos.forEach(function (c) {
        c.el.style.transform = "translate3d(" + c.x.toFixed(1) + "px," + c.y.toFixed(1) + "px,0)";
        if (!c.ln) { return; }
        var ex = c.side === "r" ? c.x - 8 : c.x + CO_W + 8, ey = c.y + 14, dx = ex - c.ax, dy = ey - c.ay;
        c.ln.style.transform = "translate3d(" + c.ax.toFixed(1) + "px," + c.ay.toFixed(1) + "px,0) rotate(" + Math.atan2(dy, dx).toFixed(4) + "rad) scaleX(" + Math.sqrt(dx * dx + dy * dy).toFixed(1) + ")";
      });
    }
    return {
      el: sec,
      init: function () { if (still) { sec.classList.add("ax--still"); } },
      onNear: function (near) { sec.classList.toggle("is-live", near && !still); }, /* will-change only while on screen */
      measure: measure,
      progress: function (r) { var nh = navH(); return clamp((nh - r.top) / Math.max(1, r.height - (vh - nh)), 0, 1); },
      update: function (p) {
        if (mode === "still") { return; }
        var g = pose(p), n = -1, i;
        for (i = 0; i < 5; i++) { if (g[i] > 0.02) { n = i; } } /* the step whose layer is separating now (or last) */
        meter.style.transform = "scaleX(" + p.toFixed(4) + ")";
        if (n !== shown || cur !== n) {
          cos.forEach(function (c) {
            var gi = c.step < 0 ? 0 : c.step, on = g[gi] > 0.02;
            c.el.classList.toggle("is-on", on);
            c.el.classList.toggle("is-cur", mode === "cap" ? c.step === Math.max(n, 0) : (c.step >= 0 ? c.step === n : n === 0));
            if (c.ln) { c.ln.classList.toggle("is-on", on); }
          });
          shown = cur = n;
        }
        if (mode === "pin") { place(n); }
      }
    };
  }

  /* ---------- 09 · Contact: the heading arrives oversized and settles ----------
     scale 1.4 when the card's top is at the bottom of the screen, 1 when it reaches 30% of the screen; the card clips sideways */
  function contact() {
    var card = $("#contact .contact"), h = card && $(".ct-h", card), last = -1;
    if (!h || reduce) { return null; }
    return {
      el: card,
      progress: function (r) { return 1 + 0.4 * clamp((r.top - vh * 0.3) / (vh * 0.7), 0, 1); },
      update: function (s) {
        var v = Math.round(s * 1000) / 1000;
        if (v !== last) { last = v; h.style.transform = v > 1 ? "scale(" + v + ")" : ""; }
      }
    };
  }

  /* js/main.js builds the sections below the first screen after the first paint, then sets SanjidMotion.built and calls start */
  var started = false;
  function start() {
    if (started) { return; }
    started = true;
    [results(), about(), process(), contact()].forEach(add);
    wake();
  }
  M.start = start;
  if (M.built) { start(); }
})();
