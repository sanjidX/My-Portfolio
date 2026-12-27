/* The film on the home page: one camera shot through every project, driven by the scroll.
   js/main.js writes the words (heroH and filmH): the hero, the "Selected projects" title and two screens per project. Each screen
   carries data-key ("kind:shot:side"); this file finds the moment between two screens that the page is scrolled to and has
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
  window.SanjidFilm = function (film, o) {
    var stage = film.querySelector(".fm-stage"), rail = [].slice.call(film.querySelectorAll(".fm-rail a")), nav = doc.getElementById("nav");
    var beats = [].slice.call(film.querySelectorAll("[data-key]")).map(function (el) { var k = el.getAttribute("data-key").split(":"); return { el: el, kind: k[0], shot: k[1] === "top" ? "top" : +k[1], side: +k[2] || 0, at: 0 }; });
    var world = null, seen = true, u = 0, goal = 0, raf = 0, last = 0, cols = {}, vh = 1, top = 0, px = 0, py = 0, mx = 0, my = 0, shownK = -1, onStage = null, slow = 0, frames = 0, drawn = false, pace = 0;

    function colours() {
      var cs = window.getComputedStyle(root);
      beats.forEach(function (b) { var n = b.kind || "studio"; cols[n] = rgb(cs.getPropertyValue("--rm-" + n)); });
    }
    function hex(n) { var c = cols[n]; return "#" + c.map(function (v) { return (v + 256).toString(16).slice(1); }).join(""); }
    function rooms() { var r = {}; Object.keys(cols).forEach(function (k) { r[k] = hex(k); }); return r; }

    function measure() {
      var y = window.pageYOffset, r = film.getBoundingClientRect();
      vh = window.innerHeight; top = r.top + y;
      beats.forEach(function (b, i) { var q = b.el.getBoundingClientRect(); b.at = i ? q.top + y + q.height / 2 - vh / 2 : top; });
      if (world) { world.size(stage.clientWidth, stage.clientHeight); }
      scroll();
      if (!u) { u = goal; }
      go();
    }
    function scroll() {
      var y = window.pageYOffset, i = 0, n = beats.length, on = y < top + film.offsetHeight - 40;
      while (i < n - 2 && y > beats[i + 1].at) { i++; }
      goal = i + c01((y - beats[i].at) / Math.max(1, beats[i + 1].at - beats[i].at));
      if (on !== onStage) { onStage = on; nav.classList.toggle("on-film", on); if (!on) { root.style.removeProperty("--nb"); } else { pace = -1; } }
      go();
    }
    /* the camera rests while a screen's words are in the middle, and flies between */
    function ease(f) { var t = c01((f - 0.2) / 0.6); return o.reduce ? (f > 0.5 ? 1 : 0) : t * t * t * (t * (t * 6 - 15) + 10); }
    function paint(dt) {
      var i = Math.min(beats.length - 2, Math.floor(u)), a = beats[i], b = beats[i + 1], e = ease(u - i), ca = cols[a.kind || "studio"], cb = cols[b.kind || "studio"], k = i + (e > 0.5 ? 1 : 0), c;
      if (pace !== e + i) {
        pace = e + i;
        c = "rgb(" + ca.map(function (v, j) { return Math.round(v + (cb[j] - v) * e); }).join(",") + ")";
        film.style.setProperty("--room", c);
        if (onStage) { root.style.setProperty("--nb", c); }
      }
      if (k !== shownK) {
        shownK = k;
        rail.forEach(function (r) { if (r.getAttribute("data-kind") === beats[k].kind) { r.setAttribute("aria-current", "true"); } else { r.removeAttribute("aria-current"); } });
      }
      if (!world) { return; }
      world.draw(a, b, e, o.reduce ? 0 : dt, mx, my);
      if (!drawn) { drawn = true; stage.classList.add("is-3d"); }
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
      if (world && ms < 250) { frames++; slow += ms; if (frames >= 50) { if (frames && slow / frames > 24 && world.lower()) { world.size(stage.clientWidth, stage.clientHeight); } frames = slow = 0; } }
      if (seen && !doc.hidden && (u !== goal || (world && !o.reduce))) { raf = requestAnimationFrame(frame); } else { last = 0; }
    }
    function go() { if (!raf && seen && !doc.hidden) { raf = requestAnimationFrame(frame); } }

    function flat() {
      if (world) { world = null; }
      film.classList.add("is-flat");
    }
    function start() {
      o.load().then(function (r) {
        world = window.SanjidScenes.world({ theme: o.theme(), rooms: rooms(), words: r.words, fonts: r.fonts, photo: r.photo, tag: r.tag, fail: flat });
        world.size(stage.clientWidth, stage.clientHeight);
        return world.warm();
      }).then(function () {
        if (!world) { return; }
        stage.appendChild(world.canvas);
        /* the set the visitor is looking at comes first, then the next ones */
        var i = Math.round(goal), order = [];
        beats.slice(i).concat(beats).forEach(function (b) { if (b.kind && order.indexOf(b.kind) < 0) { order.push(b.kind); } });
        order.forEach(function (k) { world.add(k).then(function () { if (o.reduce) { go(); } }).catch(flat); });
        go();
      }).catch(flat);
    }

    colours();
    measure();
    window.addEventListener("scroll", scroll, { passive: true });
    if ("ResizeObserver" in window) { var ro = new ResizeObserver(measure); ro.observe(film); ro.observe(stage); } else { window.addEventListener("resize", measure); }
    if ("IntersectionObserver" in window) { new IntersectionObserver(function (en) { seen = en[en.length - 1].isIntersecting; last = 0; go(); }).observe(film); }
    doc.addEventListener("visibilitychange", function () { last = 0; go(); });
    window.addEventListener("pointermove", function (e) { if (e.pointerType === "mouse") { px = e.clientX / window.innerWidth * 2 - 1; py = e.clientY / window.innerHeight * 2 - 1; } }, { passive: true });
    if (!o.ok) { flat(); } else {
      var later = function () { setTimeout(function () { if (window.requestIdleCallback) { window.requestIdleCallback(start, { timeout: 500 }); } else { start(); } }, 150); };
      if (doc.readyState === "complete") { later(); } else { window.addEventListener("load", later); }
    }
    return { theme: function () { colours(); pace = -1; if (world) { world.theme(o.theme(), rooms()); } paint(0); go(); }, measure: measure };
  };
})();
