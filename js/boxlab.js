/* The controls of the 3D scenes, and the lab "How tight is a tight box?".

     SanjidLab.box(element, options)     the lab: a car in a 3D box, one value to set, the score it gives (the Dashcam case study)
     SanjidLab.strip(stage, options)     play, step, scrub, close-ups and the Drawing switch under a case study's scene
     SanjidLab.labels(host, names, pick) the numbered labels, also used by the project cards of the home page (js/cards.js)

   Both follow two skills. From SIMULAB: one question, one value to turn, a model of pure functions that every number and part reads from,
   chapters by contrast (too tight, just right, too loose), and a visitor who may push it past its limit. From Inkworks: one driver value
   behind everything, so it can be played, stepped and scrubbed; numbered labels that never pile up; and the ink drawing itself.
   js/scenes.js draws the 3D; all words come from js/content.js (boxlab, viewer, work.scenes.steps). Without 3D the lab keeps its slider,
   curve and scores beside a flat drawing, and the case studies keep their pictures with no controls. */
(function () {
  "use strict";
  var doc = document, reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  function esc(s) { return String(s === undefined || s === null ? "" : s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;"); }
  function fill(t, o) { return String(t || "").replace(/\{(\w+)\}/g, function (m, k) { return o[k] === undefined ? m : o[k]; }); }
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function sm(t) { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); }
  function pct(v) { return Math.round(v * 100) + "%"; }
  function $(s, el) { return el.querySelector(s); }
  function $$(s, el) { return [].slice.call(el.querySelectorAll(s)); }
  var IC = {
    play: '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M8 5.5v13l10.5-6.5z" fill="currentColor"/></svg>',
    pause: '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M8 5.5v13M16 5.5v13" stroke="currentColor" stroke-width="3" stroke-linecap="round"/></svg>',
    prev: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14.5 6l-6 6 6 6"/></svg>',
    next: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9.5 6l6 6-6 6"/></svg>'
  };

  /* ---------- the model ----------
     m is the space on every side as a share of the car's size, so the box is (1 + 2m) times the exact box in each direction. The overlap
     (intersection over union) of two boxes with the same centre is then the smaller one over the bigger one: to the power of 3 for a box in
     3D, of 2 for a box in a picture. By hand: m = 0.1 gives 1 / 1.2³ = 58% and 1 / 1.2² = 69%; m = -0.1 gives 0.8³ = 51% and 0.8² = 64% */
  var MIN = -0.2, MAX = 0.4;
  function overlap(m, n) { var g = Math.pow(1 + 2 * m, n); return g > 1 ? 1 / g : g; }
  function read(m, W) {
    var three = overlap(m, 3), flat = overlap(m, 2), v = W.verdict, near = Math.abs(m) < 0.0125;
    return { m: m, three: three, flat: flat, pass: three >= W.pass, near: near,
      text: fill(near ? v.exact : m > 0 ? (three < W.pass && flat >= W.pass ? v.gap : v.loose) : (three < W.pass && flat >= W.pass ? v.tightGap : v.tight), { rest: pct(1 - three), flat: pct(flat), three: pct(three) }),
      cm: W.size.map(function (s) { return Math.round(Math.abs(m) * s * 100); }) };
  }
  function signed(m) { var p = Math.round(m * 100); return (p > 0 ? "+" : p < 0 ? "−" : "") + Math.abs(p) + "%"; }

  /* ---------- the Drawing switch: one choice for every scene that has it, remembered like the theme ---------- */
  var drawn = false, boards = [];
  try { drawn = localStorage.getItem("scene-style") === "drawing"; } catch (e) {}
  function setDrawn(on) {
    drawn = on;
    try { localStorage.setItem("scene-style", on ? "drawing" : "studio"); } catch (e) {}
    boards = boards.filter(function (b) { return b.el.isConnected; });
    boards.forEach(function (b) { b.apply(); });
  }
  function drawSwitch(host, btn, view) { /* view(): the 3D view, once there is one */
    var b = { el: host, apply: function () {
      var v = view(), want = drawn;
      btn.setAttribute("aria-checked", String(want));
      if (v) { v.ink(want).then(function () { if (drawn === want) { host.classList.toggle("is-ink", want); } }); }
    } };
    btn.addEventListener("click", function () { setDrawn(!drawn); });
    boards.push(b); b.apply();
    return b;
  }
  function switchH(V) { return '<button class="lb-sw" type="button" role="switch" aria-checked="false"><i aria-hidden="true"></i>' + esc(V.drawing) + "</button>"; }

  /* ---------- numbered labels ----------
     Each label stands at the side of the picture its part is on, joined to it by a line with one bend. They are laid out again for every
     picture: sorted by height, pushed apart, kept clear of the corners. On a narrow picture only the numbers show, beside their parts */
  function labels(host, list, onPick) {
    var box = doc.createElement("div"), W = 0, H = 0, narrow = false, key = "";
    box.className = "nl";
    box.innerHTML = '<svg aria-hidden="true">' + list.map(function () { return '<polyline/><circle r="3"/>'; }).join("") + "</svg>" + list.map(function (n, i) {
      return (onPick ? '<button type="button" class="nl-b" aria-pressed="false"' : '<span class="nl-b"') + ' data-i="' + i + '"><b>' + (i + 1) + "</b><span>" + esc(n) + "</span></" + (onPick ? "button>" : "span>");
    }).join("");
    host.appendChild(box);
    var els = $$(".nl-b", box), lines = $$("polyline", box), dots = $$("circle", box), size = [], at = -1;
    function measure() { W = box.clientWidth; H = box.clientHeight; narrow = W < 560; box.classList.toggle("nl--s", narrow); size = els.map(function (e) { return [e.offsetWidth, e.offsetHeight]; }); key = ""; }
    if ("ResizeObserver" in window) { new ResizeObserver(measure).observe(box); }
    if (onPick) { els.forEach(function (e, i) { e.addEventListener("click", function () { onPick(i); }); }); }
    return {
      el: box,
      text: function (i, t) { var s = $("span", els[i]); if (s.textContent !== t) { s.textContent = t; measure(); } },
      mark: function (i) { at = i; els.forEach(function (e, k) { if (onPick) { e.setAttribute("aria-pressed", String(k === i)); } e.classList.toggle("is-on", k === i); }); box.classList.toggle("nl--one", i >= 0); },
      place: function (pins, top, foot) {
        if (!W) { measure(); if (!W) { return; } }
        var k = pins.map(function (p) { return Math.round(p[0] * W) + "," + Math.round(p[1] * H); }).join() + at, side = { l: [], r: [] };
        if (k === key) { return; }
        key = k; top = top || 14; foot = foot || 14;
        pins.forEach(function (p, i) {
          var x = p[0] * W, y = p[1] * H, off = x < 4 || x > W - 4 || y < 4 || y > H - 4 || (at >= 0 && at !== i), q = { i: i, x: x, y: y, w: size[i][0], h: size[i][1] };
          els[i].classList.toggle("is-off", off); lines[i].style.opacity = dots[i].style.opacity = off ? 0 : "";
          if (onPick) { els[i].tabIndex = off && at < 0 ? -1 : 0; }
          if (!off) { side[x < W / 2 ? "l" : "r"].push(q); }
        });
        ["l", "r"].forEach(function (s) {
          var a = side[s].sort(function (p, q) { return p.y - q.y; }), n, o;
          a.forEach(function (q) { q.t = clamp(q.y - q.h / 2 - (narrow ? 26 : 34), top, H - foot - q.h); });
          for (n = 1; n < a.length; n++) { a[n].t = Math.max(a[n].t, a[n - 1].t + a[n - 1].h + 8); }
          o = a.length ? a[a.length - 1].t + a[a.length - 1].h - (H - foot) : 0;
          for (n = a.length - 1; n >= 0 && o > 0; n--) { a[n].t -= o; o = n ? a[n - 1].t + a[n - 1].h + 8 - a[n].t : 0; }
          a.forEach(function (q) {
            var left = s === "l", lx = narrow ? clamp(q.x + (left ? -q.w - 16 : 16), 6, W - q.w - 6) : left ? Math.max(14, Math.min(W * 0.1, q.x - q.w - 40)) : Math.min(W - q.w - 14, Math.max(W * 0.9 - q.w, q.x + 40)), my = q.t + q.h / 2, ex = left ? lx + q.w : lx, back = left ? q.x < ex + 14 : q.x > ex - 14, up = q.y < q.t;
            els[q.i].style.transform = "translate(" + Math.round(lx) + "px," + Math.round(q.t) + "px)";
            /* a part that lies behind its own label is joined to the number, so the line never runs through the words */
            if (back) { lines[q.i].setAttribute("points", (lx + 13).toFixed(1) + "," + (up ? my - 13 : my + 13).toFixed(1) + " " + q.x.toFixed(1) + "," + q.y.toFixed(1)); } else lines[q.i].setAttribute("points", ex.toFixed(1) + "," + my.toFixed(1) + " " + (ex + (q.x - ex) * 0.4).toFixed(1) + "," + my.toFixed(1) + " " + q.x.toFixed(1) + "," + q.y.toFixed(1));
            dots[q.i].setAttribute("cx", q.x.toFixed(1)); dots[q.i].setAttribute("cy", q.y.toFixed(1));
          });
        });
      }
    };
  }

  /* ---------- the lab ---------- */
  var CW = 960, CH = 210, CT = 16, CB = 178; /* the curve's drawing: width, height, the lines of 100% and 0% */
  function cx(m) { return (m - MIN) / (MAX - MIN) * CW; }
  function cy(v) { return CB - v * (CB - CT); }
  function curve(n) { for (var o = "", i = 0; i <= 120; i++) { var m = MIN + (MAX - MIN) * i / 120; o += (i ? "L" : "M") + cx(m).toFixed(1) + " " + cy(overlap(m, n)).toFixed(1); } return o; }
  function flatCar() { /* stands in for the 3D: the car from the side, the exact box and the visitor's */
    return '<svg class="lb-flat" viewBox="0 0 640 360" aria-hidden="true"><path class="lb-car" d="M176 236q-10-2-10-14v-30q0-12 14-15l44-9 40-34q8-7 20-7h86q12 0 20 8l34 33 46 9q14 3 14 17v28q0 12-10 14z"/><path class="lb-win" d="M240 166l32-28q5-4 12-4h34v32zM330 134h38q8 0 13 5l27 27h-78z"/><circle cx="228" cy="236" r="25"/><circle cx="416" cy="236" r="25"/><rect class="lb-ref"/><rect class="lb-you"/></svg>';
  }
  function box(el, o) {
    var W = o.words, V = o.viewer, m = W.start, live = !!o.live, view = null, tour = 0, raf = 0, build = reduce ? 1 : 0, seen = false, id = o.id || "lb", tags = null, say = 0;
    el.className = "lab" + (el.className ? " " + el.className : "");
    el.innerHTML = '<div class="lb"><div class="lb-top"><div class="lb-stage"' + (live ? ' data-s3="boxlab" data-live="lab"' : "") + ' role="img" aria-label="' + esc(W.describe) + '">' + (live ? "" : flatCar()) + "</div>" +
      '<div class="lb-read"><p class="lb-score"><b></b><span>' + esc(W.three) + '</span></p><p class="lb-state"><i aria-hidden="true"></i><b></b><span>' + esc(fill(W.mark, { pass: pct(W.pass) })) + '</span></p><p class="lb-say"></p>' +
      '<dl><div><dt>' + esc(W.flat.charAt(0).toUpperCase() + W.flat.slice(1)) + '</dt><dd class="lb-f"></dd></div><div><dt>' + esc(W.margin) + '</dt><dd class="lb-cm"></dd></div></dl></div></div>' +
      '<div class="lb-ctl"><div class="lb-ch" role="group" aria-label="' + esc(V.steps) + '">' + W.chapters.map(function (c, i) { return '<button type="button" data-i="' + i + '" aria-pressed="false">' + esc(c.label) + "</button>"; }).join("") + "</div>" +
      (reduce ? "" : '<button class="lb-play" type="button">' + IC.play + "<span>" + esc(W.play) + "</span></button>") + (live ? switchH(V) : "") + "</div>" +
      '<div class="lb-plot"><div class="lb-pt"><span>' + esc(W.chart.title) + '</span><span class="lb-key"><i class="is-3"></i>' + esc(W.chart.three) + '</span><span class="lb-key"><i class="is-2"></i>' + esc(W.chart.flat) + "</span></div>" +
      '<div class="lb-cv"><svg viewBox="0 0 ' + CW + " " + CH + '" preserveAspectRatio="none" aria-hidden="true">' +
      '<path class="lb-g" d="M0 ' + CT + "H" + CW + "M0 " + CB + "H" + CW + '"/><path class="lb-p" d="M0 ' + cy(W.pass) + "H" + CW + '"/><path class="lb-0" d="M' + cx(0) + " " + CT + "V" + CB + '"/><path class="lb-2" d="' + curve(2) + '"/><path class="lb-3" d="' + curve(3) + '"/></svg>' +
      '<span class="lb-t" style="top:' + cy(W.pass) / CH * 100 + '%">' + esc(fill(W.mark, { pass: pct(W.pass) })) + '</span><span class="lb-x" style="left:' + cx(0) / CW * 100 + '%">0%</span><span class="lb-x" style="left:0">' + signed(MIN) + " <span>" + esc(W.chart.cut) + '</span></span><span class="lb-x lb-x--r"><span>' + esc(W.chart.loose) + "</span> " + signed(MAX) + "</span>" +
      '<i class="lb-l"></i><i class="lb-d is-2"></i><i class="lb-d is-3"></i><i class="lb-h" hidden></i><span class="lb-tip" hidden></span>' +
      '<input class="lb-in" type="range" min="' + MIN * 100 + '" max="' + MAX * 100 + '" step="1" value="' + m * 100 + '" aria-label="' + esc(W.slider) + '"></div></div>' +
      '<p class="sr" aria-live="polite"></p><table class="sr"><caption>' + esc(W.chart.title) + "</caption><tr><th>" + esc(W.chart.m) + "</th><th>" + esc(W.chart.three) + "</th><th>" + esc(W.chart.flat) + "</th></tr>" +
      [-0.2, -0.1, -0.05, 0, 0.05, 0.1, 0.2, 0.3, 0.4].map(function (q) { return "<tr><td>" + signed(q) + "</td><td>" + pct(overlap(q, 3)) + "</td><td>" + pct(overlap(q, 2)) + "</td></tr>"; }).join("") + "</table>" +
      '<p class="lb-note">' + esc(W.note) + "</p></div>";
    var stage = $(".lb-stage", el), input = $(".lb-in", el), out = $("[aria-live]", el), plot = $(".lb-cv", el), chs = $$(".lb-ch button", el), play = $(".lb-play", el), hair = $(".lb-h", el), tip = $(".lb-tip", el);
    var E = { score: $(".lb-score b", el), state: $(".lb-state", el), word: $(".lb-state b", el), say: $(".lb-say", el), f: $(".lb-f", el), cm: $(".lb-cm", el), line: $(".lb-l", el), d2: $(".lb-d.is-2", el), d3: $(".lb-d.is-3", el) };
    function text(n, t) { if (n.textContent !== t) { n.textContent = t; } }
    function show(quiet) {
      var r = read(m, W), x = cx(m) / CW * 100 + "%", ch = W.chapters.filter(function (c) { return Math.abs(c.at - m) < 0.0051; })[0];
      text(E.score, pct(r.three)); text(E.word, r.pass ? W.passes : W.fails); E.state.classList.toggle("is-ok", r.pass);
      text(E.say, (ch ? ch.text + " " : "") + (ch && r.near ? "" : r.text)); text(E.f, pct(r.flat));
      text(E.cm, Math.round(m * 100) ? fill(m > 0 ? W.outside : W.cutBy, { l: r.cm[0], w: r.cm[1], h: r.cm[2] }) : W.none);
      E.line.style.left = E.d2.style.left = E.d3.style.left = x; E.d2.style.top = cy(r.flat) / CH * 100 + "%"; E.d3.style.top = cy(r.three) / CH * 100 + "%";
      chs.forEach(function (b, i) { b.setAttribute("aria-pressed", String(!!ch && W.chapters[i] === ch)); });
      input.value = Math.round(m * 100);
      input.setAttribute("aria-valuetext", fill(W.value, { m: signed(m), three: pct(r.three), flat: pct(r.flat) }));
      if (view) { view.set(m, build); if (tags) { tags.text(2, W.pins[2][m < 0 ? 0 : 1]); } }
      if (!live) { rects(); }
      if (!quiet) { clearTimeout(say); say = setTimeout(function () { text(out, pct(r.three) + " " + W.three + ". " + E.word.textContent + ". " + E.say.textContent); }, 500); }
    }
    function rects() { /* the exact box is measured from the drawing itself */
      var x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9, g = 1 + 2 * m;
      $$(".lb-car,circle", el).forEach(function (n) { var b = n.getBBox(); x0 = Math.min(x0, b.x); y0 = Math.min(y0, b.y); x1 = Math.max(x1, b.x + b.width); y1 = Math.max(y1, b.y + b.height); });
      [[".lb-ref", 1], [".lb-you", g]].forEach(function (q) { var r = $(q[0], el), w = (x1 - x0) * q[1], h = (y1 - y0) * q[1]; r.setAttribute("x", (x0 + x1 - w) / 2); r.setAttribute("y", (y0 + y1 - h) / 2); r.setAttribute("width", w); r.setAttribute("height", h); });
    }
    /* one animation at a time: a glide to a value, or the tour through the chapters */
    function glide(to, ms, then) {
      var from = m, t0 = 0;
      cancelAnimationFrame(raf);
      if (reduce) { m = to; show(); if (then) { then(); } return; }
      raf = requestAnimationFrame(function step(now) {
        t0 = t0 || now;
        var k = clamp((now - t0) / ms, 0, 1);
        m = from + (to - from) * sm(k); show(!!tour);
        if (k < 1) { raf = requestAnimationFrame(step); } else { m = to; show(!!tour); if (then) { then(); } }
      });
    }
    var wait = 0;
    function stop() { tour = 0; clearTimeout(wait); cancelAnimationFrame(raf); if (play) { play.innerHTML = IC.play + "<span>" + esc(W.play) + "</span>"; } }
    function start() {
      var order = [0, 2, 1], n = 0;
      stop(); tour = 1; play.innerHTML = IC.pause + "<span>" + esc(W.stop) + "</span>";
      (function go() { if (!tour) { return; } if (n >= order.length) { stop(); show(); return; } glide(W.chapters[order[n++]].at, 1500, function () { wait = setTimeout(go, n < order.length ? 2300 : 300); }); })();
    }
    if (play) { play.addEventListener("click", function () { if (tour) { stop(); show(); } else { start(); } }); }
    chs.forEach(function (b, i) { b.addEventListener("click", function () { stop(); glide(W.chapters[i].at, 700); }); });
    input.addEventListener("input", function () { stop(); m = +input.value / 100; show(); });
    /* the curve is the slider: a press or a drag anywhere on it sets the value there; the pointer resting on it reads a value off */
    var grab = false;
    function at(e) { var r = plot.getBoundingClientRect(); return clamp(Math.round((MIN + (MAX - MIN) * (e.clientX - r.left) / r.width) * 100) / 100, MIN, MAX); }
    function hint(e) {
      var on = !grab && e && e.pointerType === "mouse", q = on ? at(e) : 0;
      hair.hidden = tip.hidden = !on;
      if (on) { hair.style.left = cx(q) / CW * 100 + "%"; tip.textContent = signed(q) + "  ·  " + W.chart.three + " " + pct(overlap(q, 3)) + "  ·  " + W.chart.flat + " " + pct(overlap(q, 2)); tip.style.left = clamp(cx(q) / CW * plot.clientWidth, tip.offsetWidth / 2, plot.clientWidth - tip.offsetWidth / 2) + "px"; }
    }
    plot.addEventListener("pointerdown", function (e) { if (e.button) { return; } e.preventDefault(); grab = true; plot.setPointerCapture(e.pointerId); input.focus({ preventScroll: true }); stop(); m = at(e); show(); hint(); });
    plot.addEventListener("pointermove", function (e) { if (grab) { m = at(e); show(); } else { hint(e); } });
    ["pointerup", "pointercancel"].forEach(function (n) { plot.addEventListener(n, function () { grab = false; }); });
    plot.addEventListener("pointerleave", function () { hint(); });

    /* the box puts itself together the first time it is seen */
    function assemble() {
      if (build || !view || !seen) { return; }
      var t0 = 0;
      requestAnimationFrame(function step(now) { t0 = t0 || now; build = clamp((now - t0) / 1300, 0.001, 1); if (view) { view.set(m, build); } if (build < 1) { requestAnimationFrame(step); } });
    }
    if (live) {
      var sw = drawSwitch(stage, $(".lb-sw", el), function () { return view; });
      if ("IntersectionObserver" in window) { var io = new IntersectionObserver(function (en) { if (en[en.length - 1].isIntersecting) { seen = true; io.disconnect(); assemble(); } }, { threshold: 0.35 }); io.observe(stage); } else { seen = true; }
      stage.s3use = function (v) { view = v; tags = labels(stage, [W.pins[0], W.pins[1], W.pins[2][1], W.pins[3]]); sw.apply(); show(true); assemble(); };
      stage.s3frame = function (pins) { if (tags) { tags.el.classList.toggle("is-in", build > 0.7); if (Math.abs(m) < 0.03) { pins[2] = [-1, -1]; } tags.place(pins); } };
      stage.s3gone = function () { live = false; view = null; tags = null; stage.classList.remove("is-ink"); stage.removeAttribute("data-s3"); stage.innerHTML = flatCar(); var b = $(".lb-sw", el); if (b) { b.parentNode.removeChild(b); } show(true); };
    }
    show(true);
    return { value: function () { return m; }, set: function (v) { stop(); m = clamp(v, MIN, MAX); show(); } };
  }

  /* ---------- the controls under a case study's scene ----------
     o: { host: the place of the 3D view, words: viewer, steps: names, shots: [{ name, line }], hint: element } */
  function strip(stage, o) {
    var V = o.words, host = o.host, el = doc.createElement("div"), view = null, tags = null, segs, bar, input, cap, cur = -1, seek = false, was = false;
    el.className = "sc";
    el.hidden = true;
    stage.parentNode.insertBefore(el, stage.nextSibling);
    function stepAt(t) { for (var i = view.steps.length - 1; i > 0; i--) { if (t >= view.steps[i][0]) { return i; } } return 0; }
    function go(i, dir) { view.run(view.steps[i][1], dir); playing(false); }
    function step(dir) {
      var n = view.steps.length, t = view.time(), i = stepAt(t), s = view.steps[i][1];
      if (dir > 0) { i = t < s - 0.05 ? i : (i + 1) % n; } else { i = t > s + 0.05 ? i : (i + n - 1) % n; }
      go(i, dir);
    }
    function playing(on) { var b = $(".sc-play", el); b.innerHTML = on ? IC.pause : IC.play; b.setAttribute("aria-label", on ? V.pause : V.play); }
    function pick(i) {
      var now = tags.on === i ? -1 : i, s = o.shots[now];
      tags.on = now; tags.mark(now); view.shot(now + 1);
      /* the picture is left clear in a close-up: its number, name and line stand below it, with the other numbers to go on to */
      cap.innerHTML = s ? '<p aria-live="polite">' + (s.line.toLowerCase().indexOf(s.name.toLowerCase()) < 0 ? "<strong>" + esc(s.name.charAt(0).toUpperCase() + s.name.slice(1)) + ".</strong> " : "") + esc(s.line) + '</p><div class="sc-cl">' + o.shots.map(function (q, k) { return '<button type="button" class="sc-k" data-k="' + k + '" aria-pressed="' + (k === now) + '" aria-label="' + esc(fill(V.closeup, { n: k + 1, name: q.name })) + '"><b>' + (k + 1) + "</b></button>"; }).join("") + '<button type="button" class="sc-w">' + esc(V.whole) + "</button></div>" : "";
      if (s && !view.playing() && Math.abs(view.time() - view.look[now]) > 0.01) { view.run(view.look[now], 0); } /* a moment that shows the part */
      (s ? $('[data-k="' + now + '"]', cap) : $('[data-i="' + i + '"]', tags.el)).focus({ preventScroll: true });
      cap.classList.toggle("is-in", !!s);
      if (o.hint) { o.hint.classList.add("is-off"); }
    }
    host.s3use = function (v) {
      view = v;
      var L = v.len, names = o.steps;
      el.innerHTML = '<div class="sc-cap"></div><div class="sc-row"><div class="sc-btns"><button type="button" class="sc-b" data-d="-1" aria-label="' + esc(V.prev) + '">' + IC.prev + "</button>" + (reduce ? '<span class="sc-play" hidden></span>' : '<button type="button" class="sc-b sc-play"></button>') + '<button type="button" class="sc-b" data-d="1" aria-label="' + esc(V.next) + '">' + IC.next + "</button></div>" +
        '<div class="sc-line"><div class="sc-tr"><i class="sc-f"></i>' + v.steps.slice(1).map(function (s) { return '<i class="sc-m" style="left:' + s[0] / L * 100 + '%"></i>'; }).join("") + '<input type="range" min="0" max="' + L + '" step="0.05" value="0" aria-label="' + esc(V.scrub) + '"></div>' +
        '<div class="sc-n' + (v.steps.some(function (s, i) { return (i + 1 < v.steps.length ? v.steps[i + 1][0] : L) - s[0] < L * 0.12; }) ? " sc-n--even" : "") + '">' + names.map(function (n, i) { var a = i ? v.steps[i][0] : 0, b = v.steps[i + 1] ? v.steps[i + 1][0] : L; return '<button type="button" data-i="' + i + '" style="flex:' + (b - a).toFixed(2) + ' 1 0">' + esc(n) + "</button>"; }).join("") + "</div></div>" + switchH(V) + "</div>";
      segs = $$(".sc-n button", el); bar = $(".sc-f", el); input = $("input", el); cap = $(".sc-cap", el);
      el.addEventListener("click", function (e) {
        var b = e.target.closest("button");
        if (!b) { return; }
        if (b.classList.contains("sc-play")) { view.play(!view.playing()); playing(view.playing()); }
        else if (b.hasAttribute("data-d")) { step(+b.getAttribute("data-d")); }
        else if (b.hasAttribute("data-i")) { go(+b.getAttribute("data-i"), 0); }
        else if (b.classList.contains("sc-w")) { pick(tags.on); }
        else if (b.hasAttribute("data-k") && +b.getAttribute("data-k") !== tags.on) { pick(+b.getAttribute("data-k")); }
      });
      /* on this page the arrow keys change the project: here they step through the scene instead */
      el.addEventListener("keydown", function (e) { if (e.target !== input && (e.key === "ArrowLeft" || e.key === "ArrowRight") && !e.altKey && !e.ctrlKey && !e.metaKey) { e.preventDefault(); e.stopPropagation(); step(e.key === "ArrowRight" ? 1 : -1); } });
      input.addEventListener("pointerdown", function () { seek = true; was = view.playing(); view.play(false); });
      ["pointerup", "pointercancel"].forEach(function (n) { input.addEventListener(n, function () { if (seek) { seek = false; if (was) { view.play(true); } playing(view.playing()); } }); });
      input.addEventListener("input", function () { if (!seek) { view.play(false); playing(false); } view.seek(+input.value); });
      tags = labels(host, o.shots.map(function (s) { return s.name; }), pick); tags.on = -1; tags.el.classList.add("is-in");
      drawSwitch(host, $(".lb-sw", el), function () { return view; });
      playing(view.playing());
      el.hidden = false;
    };
    host.s3frame = function (pins, t) {
      if (!view || !segs) { return; }
      var x = (t < 0 ? 0 : t) % view.len, i = stepAt(x);
      bar.style.transform = "scaleX(" + (x / view.len).toFixed(4) + ")";
      if (!seek) { input.value = x; }
      if (i !== cur) { cur = i; segs.forEach(function (b, k) { b.classList.toggle("is-on", k === i); }); input.setAttribute("aria-valuetext", fill(V.at, { step: o.steps[i], n: i + 1, total: segs.length })); }
      tags.place(pins, 58, 62);
    };
    host.s3gone = function () { view = null; segs = null; if (el.parentNode) { el.parentNode.removeChild(el); } if (tags) { tags.el.parentNode && tags.el.parentNode.removeChild(tags.el); tags = null; } host.classList.remove("is-ink"); };
  }

  window.SanjidLab = { box: box, strip: strip, overlap: overlap, labels: labels };
})();
