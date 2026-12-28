/* The project cards of the home page as 3D modules. js/main.js builds the cards and the carousel; this file makes one card playable.

     SanjidCards.play(card, options)     the stage of a project card: numbered labels, things to choose, one dial, close-ups
     SanjidCards.results(element, options)   the results: a list that drives the sculpture beside it

   The scene itself is in js/scenes.js. Every scene has a "player": things it can be told to show and one dial. A visitor chooses with the
   buttons under the stage or by pressing the part itself (a fader, the magnifier, an event on the timeline), and turns the dial with the
   slider or by dragging the part. Dragging anywhere else turns the whole scene. All words come from js/content.js (work.play).
   Without 3D none of this is added: the card shows its flat drawing and the same details. */
(function () {
  "use strict";
  var doc = document, reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  function esc(s) { return String(s === undefined || s === null ? "" : s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;"); }
  function fill(t, o) { return String(t || "").replace(/\{(\w+)\}/g, function (m, k) { return o[k] === undefined ? m : o[k]; }); }
  function $(s, el) { return el.querySelector(s); }
  function $$(s, el) { return [].slice.call(el.querySelectorAll(s)); }
  function cap(t) { return t.charAt(0).toUpperCase() + t.slice(1); }

  /* what the dial of each scene says. v: where it stands, P: the scene's player */
  var READ = {
    video: function (v) { return { v: Math.round(v * 100), p: Math.round(window.SanjidLab.overlap(v, 3) * 100) }; },
    transcript: function (v) { return { v: String(+v.toFixed(2)) }; },
    voice: function (v, P) { return { p: Math.round(v * 100), mean: Math.round(P.mean() * 100) }; },
    dataset: function (v, P) { return P.m < 0 ? null : { n: P.count(v), total: P.count(1) }; }
  };

  /* o: { visual, play: work.play[visual], words: work.play, shots: [{ name, line }] } */
  function play(card, o) {
    var W = o.words, Q = o.play, host = $(".pj-viz", card), free = $(".pj-free", card), foot = $(".pj-play", card), view = null, tags = null, now = null, active = false, shot = -1, E = {};
    function steps() { return $$(".pj-step", card); }

    function say(t) { if (E.say.textContent !== t) { E.say.textContent = t; } }
    function sync() { /* the buttons and the dial follow the scene, whoever moved it */
      if (!view) { return; }
      var P = view.info(), m = view.chosen(), D = Q.dial, v = view.value(), r = READ[o.visual] ? READ[o.visual](v, P) : {};
      if (m !== now) { now = m; E.chips.forEach(function (b, i) { b.setAttribute("aria-pressed", String(i - 1 === m)); }); }
      say(shot >= 0 ? o.shots[shot].line : m < 0 ? Q.all : (Q.modes[m] || {}).say || "");
      E.name.textContent = o.visual === "voice" ? Q.modes[Math.max(0, m)].label : D.label;
      if (doc.activeElement !== E.dial || +E.dial.value !== v) { E.dial.value = v; }
      E.dial.style.setProperty("--p", ((v - D.min) / (D.max - D.min) * 100).toFixed(1) + "%");
      E.read.textContent = D.read && r ? fill(Math.abs(v) < 0.006 && D.zero ? D.zero : v < 0 && D.under ? D.under : D.read, Object.assign(r, r.v < 0 ? { v: -r.v } : {})) : "";
      E.dial.setAttribute("aria-valuetext", E.read.textContent || Math.round((v - D.min) / (D.max - D.min) * 100) + "%");
    }
    /* a close-up: the camera flies to the part; its line of the project stands under the stage and is marked in "How I worked" */
    function look(i) {
      if (!view) { return; }
      shot = shot === i ? -1 : i;
      view.shot(shot + 1); tags.mark(shot);
      card.classList.toggle("is-close", shot >= 0);
      steps().forEach(function (b) { b.setAttribute("aria-pressed", String(+b.getAttribute("data-k") === shot)); });
      sync();
    }
    function choose(m) { view.choose(m); if (shot >= 0) { look(shot); } sync(); }

    host.s3use = function (v) {
      view = v;
      var D = Q.dial;
      foot.innerHTML = '<div class="pj-line"><p class="pj-say" aria-live="polite"></p><button type="button" class="pj-whole">' + esc(W.whole) + '</button></div><div class="pj-row"><div class="pj-chips" role="group" aria-label="' + esc(W.choose) + '">' +
        [{ label: W.loop }].concat(Q.modes).map(function (c, i) { return '<button type="button" aria-pressed="false" data-m="' + (i - 1) + '">' + esc(c.label) + "</button>"; }).join("") + "</div>" +
        '<label class="pj-dial"><span class="pj-dial-n"></span><output></output><input type="range" min="' + D.min + '" max="' + D.max + '" step="' + D.step + '"></label></div>';
      E = { say: $(".pj-say", foot), chips: $$(".pj-chips button", foot), dial: $("input", foot), name: $(".pj-dial-n", foot), read: $("output", foot) };
      if (!D.read) { E.read.hidden = true; }
      tags = window.SanjidLab.labels(free, o.shots.map(function (s) { return s.name; }), look);
      tags.el.classList.add("is-in");
      foot.addEventListener("click", function (e) {
        var b = e.target.closest("button");
        if (b && b.hasAttribute("data-m")) { choose(+b.getAttribute("data-m")); } else if (b) { look(shot); }
      });
      E.dial.addEventListener("input", function () { view.turn(+E.dial.value); sync(); });
      /* the arrow keys turn the dial here; they do not also move the carousel */
      E.dial.addEventListener("keydown", function (e) { if (/^Arrow/.test(e.key)) { e.stopPropagation(); } });
      steps().forEach(function (b) { b.disabled = false; });
      card.classList.add("is-live");
      view.watch(active); sync();
    };
    /* the open part of the card (the words cover the rest), in shares of the whole picture: read again only when the size changes */
    var box = null;
    function measure() { var a = host.getBoundingClientRect(), b = free.getBoundingClientRect(); box = a.width && b.width ? [(b.left - a.left) / a.width, (b.top - a.top) / a.height, b.width / a.width, b.height / a.height] : null; }
    if ("ResizeObserver" in window) { var ro = new ResizeObserver(measure); ro.observe(free); ro.observe(host); }
    host.s3free = function () { if (!box) { measure(); } return box; };
    host.s3play = function () { if (shot >= 0) { look(shot); } sync(); };
    host.s3frame = function (pins) { if (tags && box) { tags.place(pins.map(function (p) { return [(p[0] - box[0]) / box[2], (p[1] - box[1]) / box[3]]; }), 8, 8); } };
    host.s3gone = function () { view = null; card.classList.remove("is-live", "is-close"); foot.innerHTML = ""; if (tags && tags.el.parentNode) { tags.el.parentNode.removeChild(tags.el); } tags = null; steps().forEach(function (b) { b.disabled = true; b.setAttribute("aria-pressed", "false"); }); };
    card.addEventListener("click", function (e) { var b = e.target.closest(".pj-step"); if (b) { look(+b.getAttribute("data-k")); } });

    /* the words: tabs over one place */
    var tabs = $$("[role=tab]", card), panes = $$("[role=tabpanel]", card);
    function tab(i, focus) { tabs.forEach(function (t, k) { t.setAttribute("aria-selected", String(k === i)); t.tabIndex = k === i ? 0 : -1; panes[k].hidden = k !== i; }); if (focus) { tabs[i].focus({ preventScroll: true }); } }
    tabs.forEach(function (t, i) {
      t.addEventListener("click", function () { tab(i); });
      t.addEventListener("keydown", function (e) {
        var n = tabs.length, k = e.key === "ArrowRight" ? (i + 1) % n : e.key === "ArrowLeft" ? (i + n - 1) % n : e.key === "Home" ? 0 : e.key === "End" ? n - 1 : -1;
        if (k >= 0) { e.preventDefault(); e.stopPropagation(); tab(k, true); }
      });
    });
    return { active: function (on) { active = on; if (view) { view.watch(on); } } };
  }

  /* the results: the figures roll on by themselves, one after the other and round again, for as long as the section is on screen. A visitor
     can go straight to one in the list; it then stays twice as long, and the round goes on from there. It waits while the mouse or the
     keyboard is on a line of the list (time to read it) and while the sculpture is being turned by hand */
  function results(el, o) {
    var host = $("[data-s3]", el), list = $(".rs-l", el), rows = $$(".rs-b", el), view = null, at = 0, timer = 0, auto = !reduce, seen = false, held = false, turning = false;
    function show(i) { at = i; rows.forEach(function (r, k) { r.setAttribute("aria-pressed", String(k === i)); }); if (view) { view.choose(i); } }
    function plan(longer) {
      var on = auto && seen && view && !held && !turning, ms = o.every * (longer ? 2 : 1);
      clearTimeout(timer); el.classList.remove("is-auto");
      if (!on) { return; }
      el.style.setProperty("--every", ms + "ms"); void el.offsetWidth; el.classList.add("is-auto");
      timer = setTimeout(function () { show((at + 1) % rows.length); plan(); }, ms);
    }
    rows.forEach(function (r, i) { r.addEventListener("click", function () { show(i); if (held) { return; } plan(true); }); });
    show(0);
    if (!host) { el.classList.add("is-flat"); return; }
    host.s3use = function (v) { view = v; view.choose(at); plan(); };
    host.s3play = function () {};
    host.s3drag = function () { turning = true; plan(); };
    ["pointerup", "pointercancel"].forEach(function (n) { doc.addEventListener(n, function () { if (turning) { turning = false; plan(); } }); });
    host.s3gone = function () { view = null; plan(); el.classList.add("is-flat"); };
    function hold(on) { if (held !== on) { held = on; plan(); } }
    list.addEventListener("pointerover", function (e) { if (e.pointerType === "mouse") { hold(!!e.target.closest(".rs-b")); } });
    list.addEventListener("pointerleave", function () { hold(false); });
    list.addEventListener("focusin", function (e) { if (e.target.matches(":focus-visible")) { hold(true); } });
    list.addEventListener("focusout", function () { hold(false); });
    if ("IntersectionObserver" in window) { new IntersectionObserver(function (en) { var s = en[en.length - 1].isIntersecting; if (s !== seen) { seen = s; plan(); } }, { threshold: 0.3 }).observe(host); } else { seen = true; }
  }

  window.SanjidCards = { play: play, results: results, cap: cap };
})();
