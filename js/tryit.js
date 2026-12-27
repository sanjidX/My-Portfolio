/* "Label one yourself" (home page): the visitor does three small labeling jobs and the page checks each answer.
     video: draw a box around the car ahead. Scored as overlap (intersection over union) with the car's real outline, which is
            measured from the drawing itself, so the reference is always exact.
     audio: mark the stretch of noise in a waveform. The same overlap, along time only.
     text:  the same word in two messages; pick the one where it is an insult.
   All words come from the tryit block in js/content.js. js/main.js calls window.SanjidTry(element, words) once the section exists.
   Everything is drawn here (no client data). Mouse, touch and keyboard all work; nothing moves unless the visitor moves it. */
(function () {
  "use strict";
  var NS = "http://www.w3.org/2000/svg", W = 960;
  function esc(s) { return String(s === undefined || s === null ? "" : s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;"); }
  function fill(t, o) { return String(t || "").replace(/\{(\w+)\}/g, function (m, k) { return o[k] === undefined ? m : o[k]; }); }
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function n1(v) { return Math.round(v * 10) / 10; }
  function R(x, y, w, h, f, rx) { return '<rect x="' + n1(x) + '" y="' + n1(y) + '" width="' + n1(w) + '" height="' + n1(h) + '" fill="' + f + '"' + (rx ? ' rx="' + rx + '"' : "") + "/>"; }
  function P(d, f, more) { return '<path d="' + d + '" fill="' + f + '"' + (more || "") + "/>"; }

  /* ---------- the video frame: a Dhaka road at dusk, 960 × 540 ----------
     A point on the road at depth t (0 at the horizon, 1 at the bottom of the frame), X from the middle, lands at pt(X, t) */
  var HZ = 250;
  function pt(X, t) { return [n1(480 + X * t), n1(HZ + 290 * t)]; }
  function roadScene() {
    var o = '<defs><linearGradient id="tySky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#16213a"/><stop offset=".55" stop-color="#4b4a66"/><stop offset=".86" stop-color="#b9745a"/><stop offset="1" stop-color="#e6a565"/></linearGradient>' +
      '<linearGradient id="tyRoad" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#4d4348"/><stop offset=".25" stop-color="#2c2b33"/><stop offset="1" stop-color="#17181d"/></linearGradient>' +
      '<linearGradient id="tyCar" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e9e6de"/><stop offset=".55" stop-color="#b9b6b2"/><stop offset="1" stop-color="#6d6c70"/></linearGradient>' +
      '<linearGradient id="tyGlass" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#5a6076"/><stop offset=".45" stop-color="#252a38"/><stop offset="1" stop-color="#171a23"/></linearGradient>' +
      '<radialGradient id="tyTail"><stop offset="0" stop-color="#ff5a4a" stop-opacity=".75"/><stop offset="1" stop-color="#ff3b30" stop-opacity="0"/></radialGradient>' +
      '<radialGradient id="tySun"><stop offset="0" stop-color="#ffdca0" stop-opacity=".85"/><stop offset="1" stop-color="#ffb870" stop-opacity="0"/></radialGradient></defs>';
    var i, k, a, b, c, d, x, y, s, wires = [[], [], []];
    o += R(0, 0, W, HZ + 2, "url(#tySky)") + '<ellipse cx="640" cy="248" rx="300" ry="96" fill="url(#tySun)"/>';
    /* buildings: two rows, the near one darker and with lit windows */
    [[0, 58, 60], [54, 44, 88], [96, 70, 48], [170, 40, 96], [214, 62, 66], [284, 50, 38], [340, 36, 58], [380, 60, 30], [566, 46, 34], [616, 38, 62], [660, 74, 44], [738, 42, 84], [784, 66, 56], [856, 48, 104], [908, 60, 70]].forEach(function (r) { o += R(r[0], HZ - r[2], r[1], r[2] + 2, "#54465a"); });
    [[0, 86, 118], [92, 60, 78], [158, 74, 132], [238, 52, 70], [690, 64, 72], [760, 82, 126], [848, 50, 84], [902, 70, 142]].forEach(function (r, n) {
      o += R(r[0], HZ - r[2] + 14, r[1], r[2], "#2b2633");
      for (k = 0; k < 14; k++) {
        x = r[0] + 9 + (k % 4) * (r[1] - 18) / 3.6;
        y = HZ - r[2] + 26 + Math.floor(k / 4) * 20;
        if ((k * 7 + n * 5) % 3 === 0 && y < HZ - 8) { o += R(x, y, 7, 9, "#f0bd74"); }
      }
    });
    /* the verge, the road and its markings, wider as they come closer */
    o += R(0, HZ, W, 290, "#2a262a");
    a = pt(-60, 0.0); b = pt(660, 1);
    o += P("M" + (a[0] + 42) + " " + HZ + "H498L" + b[0] + " " + b[1] + "H" + (960 - b[0]) + "Z", "url(#tyRoad)");
    [-1, 1].forEach(function (q) {
      a = pt(612 * q, 1); b = pt(640 * q, 1);
      o += P("M" + (480 + 16 * q) + " " + HZ + "L" + a[0] + " " + a[1] + "H" + b[0] + "Z", "#c9b8a2", ' opacity=".55"');
      [[0.05, 0.075], [0.11, 0.155], [0.215, 0.3], [0.4, 0.55], [0.74, 1]].forEach(function (z) {
        a = pt(208 * q, z[0]); b = pt(220 * q, z[0]); c = pt(220 * q, z[1]); d = pt(208 * q, z[1]);
        o += P("M" + a + "L" + b + "L" + c + "L" + d + "Z", "#e4dccd", ' opacity=".8"');
      });
    });
    /* roadside poles and their sagging wires */
    [0.09, 0.15, 0.26, 0.47, 0.92].forEach(function (t) {
      a = pt(-850, t); s = 640 * t;
      o += R(a[0] - 5 * t, a[1] - s, 11 * t, s, "#171419") + R(a[0] - 60 * t, a[1] - s * 0.94, 120 * t, 7 * t, "#171419");
      [-52, 0, 52].forEach(function (off, w) { wires[w].push([a[0] + off * t, a[1] - s * 0.95]); });
    });
    wires.forEach(function (w) {
      for (i = 1, d = "M" + n1(w[0][0]) + " " + n1(w[0][1]); i < w.length; i++) { d += "Q" + n1((w[i - 1][0] + w[i][0]) / 2) + " " + n1((w[i - 1][1] + w[i][1]) / 2 + 34 * i / 3) + " " + n1(w[i][0]) + " " + n1(w[i][1]); }
      o += '<path d="' + d + '" fill="none" stroke="#171419" stroke-width="1.6"/>';
    });
    /* an auto-rickshaw farther ahead: not the target */
    o += '<g transform="translate(372 318) scale(.86 1.16)"><ellipse cy="1" rx="33" ry="4" fill="#000" opacity=".45"/>' + R(-25, -10, 8, 11, "#0d0d10", 2) + R(17, -10, 8, 11, "#0d0d10", 2) +
      P("M-28 -8V-34Q-28 -40 -24 -42L-20 -60Q-18 -66 -11 -66H11Q18 -66 20 -60L24 -42Q28 -40 28 -34V-8Z", "#2c6b4b") + P("M-20 -44L-17 -57Q-16 -60 -12 -60H12Q16 -60 17 -57L20 -44Z", "#16241f") +
      R(-25, -30, 7, 6, "#ff6a55", 1.5) + R(18, -30, 7, 6, "#ff6a55", 1.5) + R(-10, -24, 20, 8, "#d9cfa8", 1) + "</g>";
    /* the car ahead. Everything in .ty-target counts for the reference box; its shadow and the glow of its lights do not */
    o += '<g transform="translate(528 378)"><ellipse cy="2" rx="102" ry="10" fill="#000" opacity=".5"/><g class="ty-target">' +
      R(-76, -24, 27, 26, "#0c0c0f", 5) + R(49, -24, 27, 26, "#0c0c0f", 5) +
      P("M-82 -78h-7q-5 0 -5 6v4q0 5 6 5h8zM82 -78h7q5 0 5 6v4q0 5 -6 5h-8z", "#77767a") +
      P("M-70 -66L-52 -108Q-48 -117 -37 -118Q0 -121 37 -118Q48 -117 52 -108L70 -66Z", "url(#tyCar)") +
      P("M-58 -70L-44 -104Q-41 -109 -35 -110Q0 -112 35 -110Q41 -109 44 -104L58 -70Z", "url(#tyGlass)") +
      P("M-85 -20V-50Q-85 -66 -70 -70Q0 -75 70 -70Q85 -66 85 -50V-20Q85 -10 75 -10H-75Q-85 -10 -85 -20Z", "url(#tyCar)") +
      P("M-85 -27H85V-20Q85 -10 75 -10H-75Q-85 -10 -85 -20Z", "#34343a") +
      '<path d="M-50 -68L-46 -34H46L50 -68" fill="none" stroke="#5c5b60" stroke-width="1.6"/>' +
      P("M-83 -60Q-70 -65 -53 -64L-51 -48H-84Z M83 -60Q70 -65 53 -64L51 -48H84Z", "#d9251d") + P("M-80 -56H-56V-52H-81Z M80 -56H56V-52H81Z", "#ffb3a3") + R(-15, -114, 30, 3, "#ff5a4a", 1.5) +
      R(-23, -52, 46, 14, "#efe8d6", 2) + R(-17, -48, 34, 2.4, "#6b6658") + R(-17, -44, 24, 2.4, "#6b6658") + "</g>" +
      '<circle cx="-68" cy="-55" r="34" fill="url(#tyTail)"/><circle cx="68" cy="-55" r="34" fill="url(#tyTail)"/></g>';
    /* the bonnet of the recording car, and the camera's own text */
    o += P("M0 540V514Q200 470 480 468Q760 470 960 514V540Z", "#0b0b0e") + '<path d="M0 514Q200 470 480 468Q760 470 960 514" fill="none" stroke="#8a6a5c" stroke-width="2" opacity=".6"/>' +
      '<g class="ty-osd"><text x="28" y="42">17:42:08</text></g>';
    return o;
  }

  /* ---------- the sound: 120 bars over 12 seconds, 960 × 300 ----------
     Speech comes in bursts with gaps between words; the noise is one steady, low band */
  var AX = 30, AB = 7.5, AN = 120, NOISE = [51, 78], SEC = AN * AB / 12;
  function waveScene() {
    var o = "", i, h, u, on, s;
    for (i = 0; i < AN; i++) {
      u = Math.abs(Math.sin(i * 12.9898) * 43758.5453) % 1; /* the same waveform on every visit */
      on = i >= NOISE[0] && i < NOISE[1];
      if (on) { h = 40 + u * 20; } else {
        s = Math.sin(i * 0.62) * 0.6 + Math.sin(i * 0.23 + 1.2) * 0.55;
        h = s < -0.12 ? 4 + u * 4 : 26 + Math.min(1, s) * 118 * (0.62 + u * 0.38);
      }
      o += '<rect class="ty-bar" x="' + n1(AX + i * AB) + '" y="' + n1(140 - h / 2) + '" width="4" height="' + n1(h) + '" rx="2"/>';
    }
    o += '<path class="ty-axis" d="M' + AX + " 250H" + (AX + AN * AB) + '"/>';
    for (i = 0; i <= 12; i += 2) { o += '<path class="ty-axis" d="M' + n1(AX + i * SEC) + ' 250v8"/><text class="ty-sec" x="' + n1(AX + i * SEC) + '" y="280" text-anchor="middle">' + i + " s</text>"; }
    return o;
  }

  /* overlap of two boxes: the shared area over the area both cover */
  function iou(a, b) {
    var w = Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x), h = Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y), s = w > 0 && h > 0 ? w * h : 0;
    return s / (a.w * a.h + b.w * b.h - s);
  }

  window.SanjidTry = function (el, T) {
    if (!el || !T || !T.tasks) { return; }
    var tasks = T.tasks, cur = 0, done = tasks.map(function () { return false; });
    el.innerHTML = '<div class="ty-main"><div class="ty-tabs" role="tablist" aria-label="' + esc(T.label) + '">' + tasks.map(function (t, i) {
      return '<button class="ty-tab" type="button" role="tab" id="ty-t' + i + '" aria-controls="ty-p' + i + '" aria-selected="' + (i === 0) + '"' + (i ? ' tabindex="-1"' : "") + ">" + esc(t.tab) +
        '<svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true"><path d="M3 8.5l3.2 3.2L13 5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg></button>';
    }).join("") + "</div>" + tasks.map(function (t, i) {
      return '<div class="ty-p ty-p--' + esc(t.kind) + '" role="tabpanel" id="ty-p' + i + '" aria-labelledby="ty-t' + i + '"' + (i ? " hidden" : "") + '><div class="ty-stage"></div><div class="ty-side"><h3>' + esc(t.title) + "</h3><p>" + esc(t.text) +
        '</p><div class="ty-res" aria-live="polite"></div><div class="ty-act"></div></div></div>';
    }).join("") + "</div>";
    var tabs = [].slice.call(el.querySelectorAll(".ty-tab")), panes = [].slice.call(el.querySelectorAll(".ty-p"));

    function open(i, focus) {
      cur = i;
      tabs.forEach(function (b, k) { b.setAttribute("aria-selected", String(k === i)); b.tabIndex = k === i ? 0 : -1; panes[k].hidden = k !== i; });
      if (focus) { tabs[i].focus({ preventScroll: true }); }
    }
    tabs.forEach(function (b, i) { b.addEventListener("click", function () { open(i); }); });
    el.querySelector(".ty-tabs").addEventListener("keydown", function (e) {
      var n = tasks.length, to = e.key === "ArrowRight" ? (cur + 1) % n : e.key === "ArrowLeft" ? (cur + n - 1) % n : e.key === "Home" ? 0 : e.key === "End" ? n - 1 : -1;
      if (to >= 0) { e.preventDefault(); open(to, true); }
    });

    /* the answer: a score (or a verdict), one line on how to improve it, and the way on */
    function result(i, head, line, good) {
      var res = panes[i].querySelector(".ty-res"), act = panes[i].querySelector(".ty-act"), next, b;
      if (good) { done[i] = true; tabs[i].classList.add("is-done"); }
      res.className = "ty-res is-in" + (good ? " is-good" : "");
      res.innerHTML = head + "<p>" + esc(line) + "</p>";
      next = tasks.findIndex(function (t, k) { return !done[k] && k !== i; });
      if (next < 0) {
        act.innerHTML = done[i] ? '<p class="ty-all">' + esc(T.done) + "</p>" : "";
      } else if (!act.querySelector("button")) {
        act.innerHTML = '<button class="btn" type="button"></button>';
        b = act.firstChild;
        b.addEventListener("click", function () { open(+b.getAttribute("data-to"), true); });
      }
      b = act.querySelector("button");
      if (b && next >= 0) { b.setAttribute("data-to", next); b.textContent = fill(T.next, { task: tasks[next].tab.toLowerCase() }); }
    }
    function pct(v) { return '<b class="ty-score">' + Math.round(v * 100) + "%</b><span>" + esc(T.overlap) + "</span>"; }

    /* a drawing the visitor marks a box on. o: { h, html, x (true: along time only), ref(svg), say(box, ref) } */
    function pad(i, t, o) {
      var stage = panes[i].querySelector(".ty-stage"), box = null, from = null, timer = 0;
      stage.innerHTML = '<svg class="ty-svg" viewBox="0 0 ' + W + " " + o.h + '" tabindex="0" role="application" aria-label="' + esc(t.alt) + '" aria-describedby="ty-k' + i + '">' + o.html +
        '<g class="ty-ref" visibility="hidden"><rect rx="2"/><text>' + esc(T.reference) + '</text></g><g class="ty-you" visibility="hidden"><rect rx="2"/><path/></g></svg><p class="ty-keys" id="ty-k' + i + '">' + esc(t.hint) + ' <span>' + esc(T.keys) + "</span></p>";
      var svg = stage.firstChild, you = svg.querySelector(".ty-you"), ref = svg.querySelector(".ty-ref"), Y0 = 24, YH = 220;
      function place(g, b) {
        var r = g.querySelector("rect");
        r.setAttribute("x", n1(b.x)); r.setAttribute("y", n1(b.y)); r.setAttribute("width", n1(Math.max(1, b.w))); r.setAttribute("height", n1(Math.max(1, b.h)));
        g.setAttribute("visibility", "visible");
      }
      function paint() {
        if (!box) { you.setAttribute("visibility", "hidden"); return; }
        var s = Math.min(16, box.w / 3, box.h / 3), x = box.x, y = box.y, r = x + box.w, u = y + box.h;
        place(you, box);
        you.querySelector("path").setAttribute("d", "M" + n1(x) + " " + n1(y + s) + "V" + n1(y) + "H" + n1(x + s) + "M" + n1(r - s) + " " + n1(y) + "H" + n1(r) + "V" + n1(y + s) + "M" + n1(r) + " " + n1(u - s) + "V" + n1(u) + "H" + n1(r - s) + "M" + n1(x + s) + " " + n1(u) + "H" + n1(x) + "V" + n1(u - s));
      }
      function at(e) { /* the pointer in the drawing's own units */
        var m = svg.getScreenCTM(), q = svg.createSVGPoint();
        q.x = e.clientX; q.y = e.clientY;
        q = q.matrixTransform(m.inverse());
        return { x: clamp(q.x, 0, W), y: clamp(q.y, 0, o.h) };
      }
      function check() {
        var r = o.ref(svg), v = iou(box, r), tx = ref.querySelector("text");
        place(ref, r);
        tx.setAttribute("x", n1(r.x + r.w)); tx.setAttribute("y", n1(r.y - 8)); tx.setAttribute("text-anchor", "end");
        result(i, pct(v), v >= 0.9 ? t.good : o.say(box, r), v >= 0.75);
      }
      svg.addEventListener("pointerdown", function (e) {
        if (e.button) { return; }
        from = at(e);
        box = null;
        ref.setAttribute("visibility", "hidden");
        paint();
        svg.setPointerCapture(e.pointerId);
      });
      svg.addEventListener("pointermove", function (e) {
        if (!from) { return; }
        var p = at(e);
        box = { x: Math.min(from.x, p.x), y: o.x ? Y0 : Math.min(from.y, p.y), w: Math.abs(p.x - from.x), h: o.x ? YH : Math.abs(p.y - from.y) };
        paint();
      });
      svg.addEventListener("pointerup", function () {
        if (!from) { return; }
        from = null;
        if (box && box.w > 12 && box.h > 12) { check(); } else { box = null; paint(); } /* a click without a drag draws nothing */
      });
      svg.addEventListener("pointercancel", function () { from = null; box = null; paint(); });
      /* keyboard: arrows move the box, Shift with arrows resizes it from its bottom right corner */
      svg.addEventListener("keydown", function (e) {
        var dx = e.key === "ArrowRight" ? 6 : e.key === "ArrowLeft" ? -6 : 0, dy = e.key === "ArrowDown" ? 6 : e.key === "ArrowUp" ? -6 : 0;
        if (!dx && !dy && e.key !== "Enter") { return; }
        e.preventDefault();
        if (!box) { box = o.x ? { x: 300, y: Y0, w: 120, h: YH } : { x: 400, y: 200, w: 160, h: 120 }; }
        else if (e.shiftKey) { box.w = clamp(box.w + dx, 18, W - box.x); if (!o.x) { box.h = clamp(box.h + dy, 18, o.h - box.y); } }
        else { box.x = clamp(box.x + dx, 0, W - box.w); if (!o.x) { box.y = clamp(box.y + dy, 0, o.h - box.h); } }
        paint();
        clearTimeout(timer);
        timer = setTimeout(check, 450); /* checked once the keys rest, so it is read out once */
      });
    }

    tasks.forEach(function (t, i) {
      if (t.kind === "video") {
        pad(i, t, {
          h: 540, html: roadScene(),
          ref: function (svg) {
            var g = svg.querySelector(".ty-target"), b = g.getBBox(), m = g.parentNode.transform.baseVal.consolidate().matrix;
            return { x: b.x + m.e, y: b.y + m.f, w: b.width, h: b.height };
          },
          say: function (a, r) { /* the edge that is farthest off, inside or outside the car */
            var e = [["left", a.x - r.x], ["top", a.y - r.y], ["right", r.x + r.w - a.x - a.w], ["bottom", r.y + r.h - a.y - a.h]].sort(function (p, q) { return Math.abs(q[1]) - Math.abs(p[1]); })[0];
            return fill(e[1] > 0 ? t.cut : t.loose, { edge: t.edges[e[0]], n: Math.round(Math.abs(e[1])) });
          }
        });
      } else if (t.kind === "audio") {
        pad(i, t, {
          h: 300, x: true, html: waveScene(),
          ref: function () { return { x: AX + NOISE[0] * AB - 2, y: 24, w: (NOISE[1] - NOISE[0]) * AB, h: 220 }; },
          say: function (a, r) {
            var s = (a.x - r.x) / SEC, e = (a.x + a.w - r.x - r.w) / SEC, st = Math.abs(s) >= Math.abs(e), v = st ? s : e;
            return fill(st ? (v > 0 ? t.startLate : t.startEarly) : (v > 0 ? t.endLate : t.endEarly), { n: Math.abs(v).toFixed(1) });
          }
        });
      } else {
        var stage = panes[i].querySelector(".ty-stage");
        stage.innerHTML = '<div class="ty-msgs">' + t.messages.map(function (m, k) {
          var s = esc(m.text);
          if (m.word) { s = s.replace(esc(m.word), "<mark>" + esc(m.word) + "</mark>"); }
          return '<button class="ty-msg" type="button" aria-pressed="false" data-k="' + k + '"><span class="ty-ctx">' + esc(m.context) + '</span><span class="ty-say" lang="' + esc(m.lang || "en") + '">' + s + '</span><span class="ty-gl">' + esc(m.gloss) + "</span></button>";
        }).join("") + "</div>";
        stage.addEventListener("click", function (e) {
          var b = e.target.closest(".ty-msg"), m;
          if (!b) { return; }
          m = t.messages[+b.getAttribute("data-k")];
          [].forEach.call(stage.querySelectorAll(".ty-msg"), function (o) { o.setAttribute("aria-pressed", String(o === b)); });
          result(i, '<b class="ty-score ty-score--w">' + esc(m.answer ? t.right : t.wrong) + "</b>", m.why, !!m.answer);
        });
      }
    });
  };
})();
