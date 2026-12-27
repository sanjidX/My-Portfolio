/* The films on the home page: one camera shot, driven by the scroll. The first runs from the hero through every project to the results,
   the second from the quality layers to the certificates. They share one world (one WebGL canvas), which stands on the stage of the
   film that fills the screen. js/main.js writes the words. Each screen carries data-key ("kind:shot:side"); this file finds the moment between two screens that the page is scrolled to and has
   js/scenes.js (SanjidScenes.world) draw it on one sticky full-screen stage behind the words. The words scroll as on any page:
   nothing is locked, and every link, key and touch works as usual.
   The colour of the room is worked out here too, so the page has it before (and without) 3D.
   Reduced motion: no flight; the picture changes with each screen and stands still. Without WebGL, with data saver or on an error the
   film is a plain page with the flat drawings (.is-flat). */
(function () {
  "use strict";
  var doc = document, root = doc.documentElement;
  function c01(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }
  function rgb(h) { h = h.trim().replace("#", ""); return [0, 2, 4].map(function (i) { return parseInt(h.substr(i, 2), 16); }); }

  /* o: { ok (3D may run), reduce, theme (function), load (function, resolves when three.js, the scenes, the photo and the fonts are there) } */
  var films = [], world = null, begun = false, failed = false, busy = false, had = {}, owner = null, navOf = null, picks = {};
  function flatAll() { world = null; failed = true; films.forEach(function (f) { f.flat(); }); }
  /* the sets are built one at a time, always the one nearest to where the page is scrolled */
  function feed() {
    if (!world || busy) { return; }
    var y = window.pageYOffset, best = null, d = 0;
    films.forEach(function (f) { f.beats.forEach(function (b) { (b.kind ? [b.kind] : f.cast).forEach(function (k) { var e = Math.abs(b.at - y); if (!had[k] && (!best || e < d)) { best = k; d = e; } }); }); });
    if (!best) { return; }
    had[best] = busy = true;
    world.add(best).then(function () { busy = false; films.forEach(function (f) { f.go(); }); feed(); }).catch(flatAll);
  }
  function begin(o, size) {
    if (begun) { feed(); return; }
    begun = true;
    o.load().then(function (r) {
      world = window.SanjidScenes.world({ theme: o.theme(), rooms: window.SanjidScenes.rooms(), words: r.words, fonts: r.fonts, photo: r.photo, tag: r.tag, fail: flatAll });
      Object.keys(picks).forEach(function (k) { world.pick(k, picks[k]); });
      size();
      return world.warm();
    }).then(function () { if (world) { films.forEach(function (f) { f.ready(); }); feed(); } }).catch(flatAll);
  }
  window.SanjidFilm = function (film, o) {
    var stage = film.querySelector(".fm-stage"), rail = [].slice.call(film.querySelectorAll(".fm-rail a")), nav = doc.getElementById("nav");
    var beats = [].slice.call(film.querySelectorAll("[data-key]")).map(function (el) { var k = el.getAttribute("data-key").split(":"); return { el: el, kind: k[0], room: el.getAttribute("data-rm") || k[0] || "studio", shot: k[1] === "top" ? "top" : +k[1], side: +k[2] || 0, at: 0 }; });
    var up = false, seen = true, u = 0, goal = 0, raf = 0, last = 0, cols = {}, vh = 1, top = 0, px = 0, py = 0, mx = 0, my = 0, shownK = -1, slow = 0, frames = 0, pace = 0;

    function colours() {
      var cs = window.getComputedStyle(root);
      beats.forEach(function (b) { var n = b.room; cols[n] = rgb(cs.getPropertyValue("--rm-" + n)); });
    }
    function measure() {
      var y = window.pageYOffset, r = film.getBoundingClientRect();
      vh = window.innerHeight; top = r.top + y;
      beats.forEach(function (b, i) { var q = b.el.getBoundingClientRect(); 
        /* the camera holds from at to end: one moment for a screen of usual height, longer while a long text passes */
        b.at = i ? q.top + y + Math.min(q.height / 2 - vh / 2, vh * 0.1) : top; b.end = i ? Math.max(b.at, q.bottom + y - vh * 1.1) : top; });
      if (world && owner === me) { world.size(stage.clientWidth, stage.clientHeight); }
      scroll();
      if (!u) { u = goal; }
      go();
    }
    function scroll() {
      var y = window.pageYOffset, i = 0, n = beats.length, end = top + film.offsetHeight, on = y > top - 30 && y < end - 40;
      if (up && world && owner !== me && top < y + vh * 0.55 && end > y + vh * 0.45) { claim(); }
      while (i < n - 2 && y > beats[i + 1].at) { i++; }
      goal = i + c01((y - beats[i].end) / Math.max(1, beats[i + 1].at - beats[i].end));
      if (on && navOf !== me) { navOf = me; nav.classList.add("on-film"); pace = -1; } else if (!on && navOf === me) { navOf = null; nav.classList.remove("on-film"); root.style.removeProperty("--nb"); }
      go();
    }
    /* the one canvas moves to the stage of the film on screen */
    function claim() { owner = me; stage.appendChild(world.canvas); world.size(stage.clientWidth, stage.clientHeight); if (goal && Math.abs(goal - u) > 1) { u = goal; } paint(0); stage.classList.add("is-3d"); last = 0; go(); }
    /* the camera rests while a screen's words are in the middle, and flies between */
    function ease(f) { var t = c01((f - 0.2) / 0.6); return o.reduce ? (f > 0.5 ? 1 : 0) : t * t * t * (t * (t * 6 - 15) + 10); }
    function paint(dt) {
      var i = Math.min(beats.length - 2, Math.floor(u)), a = beats[i], b = beats[i + 1], e = ease(u - i), ca = cols[a.room], cb = cols[b.room], k = i + (e > 0.5 ? 1 : 0), c;
      if (pace !== e + i) {
        pace = e + i;
        c = "rgb(" + ca.map(function (v, j) { return Math.round(v + (cb[j] - v) * e); }).join(",") + ")";
        film.style.setProperty("--room", c);
        if (navOf === me) { root.style.setProperty("--nb", c); }
      }
      if (k !== shownK) {
        shownK = k;
        rail.forEach(function (r) { if (r.getAttribute("data-kind") === beats[k].kind) { r.setAttribute("aria-current", "true"); } else { r.removeAttribute("aria-current"); } });
      }
      if (!world || owner !== me) { return; }
      world.draw(a, b, e, o.reduce ? 0 : dt, mx, my);
    }
    function frame(now) {
      raf = 0;
      var ms = last ? now - last : 16.7, dt = Math.min(ms, 60) / 1000;
      last = now;
      u += (goal - u) * (o.reduce ? 1 : 1 - Math.exp(-dt * 8));
      if (Math.abs(goal - u) < 0.0004) { u = goal; }
      mx += (px - mx) * (1 - Math.exp(-dt * 4)); my += (py - my) * (1 - Math.exp(-dt * 4));
      paint(dt);
      /* a device that cannot keep up gets a softer picture, step by step */
      if (world && owner === me && ms < 250) { frames++; slow += ms; if (frames >= 50) { if (frames && slow / frames > 24 && world.lower()) { world.size(stage.clientWidth, stage.clientHeight); } frames = slow = 0; } }
      if (seen && !doc.hidden && (u !== goal || (world && owner === me && !o.reduce))) { raf = requestAnimationFrame(frame); } else { last = 0; }
    }
    function go() { if (!raf && seen && !doc.hidden) { raf = requestAnimationFrame(frame); } }

    var me = { beats: beats, cast: (film.getAttribute("data-cast") || "").split(" ").filter(Boolean), go: function () { go(); }, flat: function () { film.classList.add("is-flat"); measure(); }, ready: function () { up = true; scroll(); } };
    films.push(me);
    if (world) { up = true; }
    function start() { begin(o, function () { world.size(stage.clientWidth, stage.clientHeight); }); }

    colours();
    measure();
    window.addEventListener("scroll", scroll, { passive: true });
    if ("ResizeObserver" in window) { var ro = new ResizeObserver(measure); ro.observe(film); ro.observe(stage); } else { window.addEventListener("resize", measure); }
    if ("IntersectionObserver" in window) { new IntersectionObserver(function (en) { seen = en[en.length - 1].isIntersecting; last = 0; go(); }).observe(film); }
    doc.addEventListener("visibilitychange", function () { last = 0; go(); });
    window.addEventListener("pointermove", function (e) { if (e.pointerType === "mouse") { px = e.clientX / window.innerWidth * 2 - 1; py = e.clientY / window.innerHeight * 2 - 1; } }, { passive: true });
    if (!o.ok || failed) { film.classList.add("is-flat"); measure(); } else {
      var later = function () { setTimeout(function () { if (window.requestIdleCallback) { window.requestIdleCallback(start, { timeout: 500 }); } else { start(); } }, 150); };
      if (doc.readyState === "complete") { later(); } else { window.addEventListener("load", later); }
    }
    return { theme: function () { colours(); pace = -1; if (world) { world.theme(o.theme(), window.SanjidScenes.rooms()); } paint(0); go(); }, measure: measure,
      pick: function (kind, n) { picks[kind] = n; if (world) { world.pick(kind, n); if (o.reduce) { go(); } } } };
  };
})();
