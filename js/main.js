/* Builds every page from window.PORTFOLIO (js/content.js).
   Content lives in content.js · markup and behaviour live here · the look lives in css/style.css. */
(function () {
  "use strict";
  var C = window.PORTFOLIO;
  if (!C) { return; }

  /* ---------- helpers ---------- */
  var doc = document, root = doc.documentElement;
  var $ = function (s, el) { return (el || doc).querySelector(s); };
  var $$ = function (s, el) { return [].slice.call((el || doc).querySelectorAll(s)); };
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (location.hash) { root.style.scrollBehavior = "auto"; }
  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  /* the last word of a multi-word heading is set as an italic accent; the text itself stays identical */
  function accent(t) {
    var m = /^(.*\s)(\S+)$/.exec(String(t));
    return m ? esc(m[1]) + '<span class="acc">' + esc(m[2]) + "</span>" : esc(t);
  }
  function pad2(n) { return (n < 10 ? "0" : "") + n; }
  function put(id, html, cls) { var e = doc.getElementById(id); if (e) { e.innerHTML = html; if (cls) { e.className = cls; } } }
  function wrap(html) { return '<div class="wrap">' + html + "</div>"; }
  function curFile() { return (location.pathname.split("/").pop() || "index").replace(/\.html$/, "") + ".html"; }
  /* "Name (details)" -> details set in a quieter tone; "Bengali: Native" -> level label. Text stays identical. */
  function fmtItem(t) {
    var m = /^([^:()]+):\s+(\S.*)$/.exec(t);
    if (m) { return esc(m[1]) + '<span class="sr">:</span> <span class="lvl">' + esc(m[2]) + "</span>"; }
    m = /^(.+?)\s(\([^)]*\))$/.exec(t);
    return m ? esc(m[1]) + " <small>" + esc(m[2]) + "</small>" : esc(t);
  }
  function tagsH(list, cls) {
    return '<ul class="tags' + (cls ? " " + cls : "") + '">' + list.map(function (t) { return '<li class="tag">' + fmtItem(t) + "</li>"; }).join("") + "</ul>";
  }
  function ptsH(list) { return '<ul class="pts">' + list.map(function (t) { return "<li>" + esc(t) + "</li>"; }).join("") + "</ul>"; }
  var ARROW = '<span class="arr" aria-hidden="true">→</span>';
  var NE = '<span class="arr ne" aria-hidden="true">↗</span>';
  var BB = '<span class="bb" aria-hidden="true"></span>';

  /* ---------- icons (24px line icons) ---------- */
  function icon(path, cls) {
    return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"' + (cls ? ' class="' + cls + '"' : "") + ">" + path + "</svg>";
  }
  var IC = {
    video: '<rect x="3" y="6" width="13" height="12" rx="2"/><path d="M16 10l5-3v10l-5-3z"/>',
    audio: '<path d="M4 10v4M8 6v12M12 3v18M16 8v8M20 11v2"/>',
    text: '<path d="M4 6h16M4 12h16M4 18h10"/>',
    image: '<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="10" r="2"/><path d="M21 16l-5-5-8 9"/>',
    qa: '<circle cx="12" cy="12" r="9"/><path d="M8 12l3 3 5-6"/>',
    menu: '<path d="M4 8h16M4 16h16"/>',
    close: '<path d="M6 6l12 12M18 6L6 18"/>',
    chev: '<path d="M6 9l6 6 6-6"/>',
    arrow: '<path d="M5 12h14M13 6l6 6-6 6"/>',
    check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
    seal: '<circle cx="12" cy="9" r="6"/><path d="M8.5 14l-1.5 7 5-3 5 3-1.5-7"/>',
    mic: '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21"/>',
    link: '<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1"/><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>',
    grid: '<rect x="4" y="4" width="6.5" height="6.5" rx="1.5"/><rect x="13.5" y="4" width="6.5" height="6.5" rx="1.5"/><rect x="4" y="13.5" width="6.5" height="6.5" rx="1.5"/><rect x="13.5" y="13.5" width="6.5" height="6.5" rx="1.5"/>'
  };

  /* ---------- illustrative visuals (generated SVG, never real client data) ---------- */
  var vgc = 0;
  function gid() { return "vg" + (++vgc); } /* gradient and pattern ids must be unique on the page */
  function n1(v) { return Math.round(v * 10) / 10; }
  function rect(cls, x, y, w, h, rx) { return '<rect class="' + cls + '" x="' + n1(x) + '" y="' + n1(y) + '" width="' + n1(w) + '" height="' + n1(h) + '"' + (rx ? ' rx="' + rx + '"' : "") + "/>"; }
  function txt(cls, x, y, t, mid) { return '<text class="' + cls + '" x="' + n1(x) + '" y="' + y + '"' + (mid ? ' text-anchor="middle"' : "") + ">" + t + "</text>"; }
  function chip(x, y, w, t) { return rect("v-chip", x, y, w, 16, 8) + txt("v-tb", x + w / 2, y + 11, t, true); }
  function stops(a, b) { return '<stop class="' + a + '" offset="0"/><stop class="' + b + '" offset="1"/>'; }
  function linear(id, a, b, x2, y2) { return '<linearGradient id="' + id + '" x1="0" y1="0" x2="' + x2 + '" y2="' + y2 + '">' + stops(a, b) + "</linearGradient>"; }
  function frame(inner, alt) {
    return '<svg viewBox="0 0 320 180" role="img" aria-label="' + esc(alt) + '" xmlns="http://www.w3.org/2000/svg">' + inner + "</svg>";
  }
  /* the standard canvas: flat background with a faint accent wash */
  function W(inner, alt) {
    var g = gid();
    return frame("<defs>" + linear(g, "v-g0", "v-g1", 1, 1) + '</defs><rect class="v-bg" width="320" height="180"/><rect width="320" height="180" fill="url(#' + g + ')"/>' + inner, alt);
  }
  /* segs: [first bar, end bar, colour class, label] · rows: [speaker colour, word widths, highlighted word] */
  function wave(segs, rows) {
    var tint = { "v-a": "v-band", "v-b": "v-band2", "v-m": "v-band0" }, o = "", i, k, c, h;
    segs.forEach(function (g) {
      var x1 = 14 + g[0] * 6.4, x2 = 14 + g[1] * 6.4 - 2.8;
      o += rect(tint[g[2]], x1 - 1.5, 32, x2 - x1 + 3, 68, 7) + '<path class="v-ln" d="M' + n1(x1 + 3) + " 101H" + n1(x2 - 3) + '"/>' + txt("v-t", (x1 + x2) / 2, 113, g[3], true);
    });
    for (i = 0; i < 46; i++) {
      c = "v-a";
      for (k = 0; k < segs.length; k++) { if (i >= segs[k][0] && i < segs[k][1]) { c = segs[k][2]; } }
      h = Math.min(56, 5 + Math.abs(Math.sin(i * 0.55) * 28 + Math.cos(i * 1.7) * 13));
      o += '<rect class="' + c + ' eq" style="--k:' + i + '" x="' + n1(14 + i * 6.4) + '" y="' + n1(66 - h / 2) + '" width="3.6" height="' + n1(h) + '" rx="1.8"/>';
    }
    o += '<path class="v-head" d="M104 26V99"/><circle class="v-headf" cx="104" cy="26" r="3"/>'; /* playhead */
    rows.forEach(function (row, n) { /* transcript lines under the waveform */
      var x = 28, y = 128 + n * 16;
      o += '<circle class="' + row[0] + '" cx="18" cy="' + (y + 3) + '" r="3.5"/>';
      row[1].forEach(function (w, j) {
        if (j === row[2]) { o += rect("v-hl", x - 3, y - 3, w + 6, 12, 4); }
        o += rect("v-m", x, y, w, 6, 3);
        x += w + 8;
      });
    });
    return o;
  }
  var V = {
    video: function (sweep) {
      var id = gid(), px = sweep ? 48 : 160, ticks = "", o, x;
      /* sky, skyline and road */
      o = "<defs>" + linear(id + "s", "v-sky0", "v-sky1", 0, 1) + linear(id + "r", "v-road0", "v-road1", 0, 1) +
        '<radialGradient id="' + id + 'g">' + stops("v-glow0", "v-glow1") + '</radialGradient><radialGradient id="' + id + 't">' + stops("v-tail0", "v-tail1") + "</radialGradient></defs>" +
        '<rect width="320" height="136" fill="url(#' + id + 's)"/><ellipse cx="160" cy="68" rx="140" ry="30" fill="url(#' + id + 'g)"/>';
      [[6, 14, 12], [22, 10, 20], [36, 18, 9], [60, 9, 15], [74, 22, 7], [102, 11, 11], [118, 16, 6], [188, 13, 8], [206, 9, 17], [219, 21, 10], [246, 12, 22], [262, 17, 11], [284, 10, 16], [298, 18, 8]].forEach(function (b) {
        o += rect("v-city", b[0], 68 - b[2], b[1], b[2], 1);
      });
      o += '<rect class="v-ground" y="68" width="320" height="68"/><path fill="url(#' + id + 'r)" d="M146 68H174L322 136H-2Z"/><path class="v-edge" d="M146 68L-2 136M174 68L322 136"/>';
      /* lane markings, wider as they get closer */
      [[155.4, 105], [164.6, 215]].forEach(function (lane) {
        [[0.05, 0.1], [0.18, 0.27], [0.4, 0.55], [0.7, 0.95]].forEach(function (d) {
          var ax = lane[0] + (lane[1] - lane[0]) * d[0], bx = lane[0] + (lane[1] - lane[0]) * d[1],
            ay = n1(68 + 68 * d[0]), by = n1(68 + 68 * d[1]), aw = 0.25 + 1.5 * d[0], bw = 0.25 + 1.5 * d[1];
          o += '<path class="v-dash" d="M' + n1(ax - aw) + " " + ay + "H" + n1(ax + aw) + "L" + n1(bx + bw) + " " + by + "H" + n1(bx - bw) + 'Z"/>';
        });
      });
      /* farther vehicle, then the lead vehicle with its box and event tag */
      o += '<ellipse class="v-shadow" cx="124" cy="87" rx="13" ry="2"/>' + rect("v-wheel", 114, 82, 4, 5, 1) + rect("v-wheel", 130, 82, 4, 5, 1) +
        '<path class="v-car2" d="M114 85v-6l4-1 2-5h8l2 5 4 1v6z"/><path class="v-glass" d="M119.5 77.5l1.4-3h6.2l1.4 3z"/>' + rect("v-tail", 115, 79.5, 3.5, 1.8) + rect("v-tail", 129.5, 79.5, 3.5, 1.8) + rect("v-box2", 110, 69, 28, 21, 1) +
        '<ellipse class="v-shadow" cx="163" cy="105" rx="28" ry="4"/>' + rect("v-wheel", 143, 97, 8, 8, 2) + rect("v-wheel", 175, 97, 8, 8, 2) +
        '<path class="v-car" d="M141 101V91q0-5 6-6l5-11q1-2 4-2h14q3 0 4 2l5 11q6 1 6 6v10z"/><path class="v-glass" d="M150.5 84l4-8.5q.5-1 2-1h13q1.5 0 2 1l4 8.5z"/>' +
        '<circle cx="148" cy="92" r="9" fill="url(#' + id + 't)"/><circle cx="178" cy="92" r="9" fill="url(#' + id + 't)"/>' + rect("v-tail", 143.5, 90, 9, 3.6, 1.5) + rect("v-tail", 173.5, 90, 9, 3.6, 1.5) + rect("v-plate", 157, 94, 12, 4.5, 1) +
        '<rect class="v-box" x="136" y="68" width="54" height="42" opacity=".55"/><path class="v-corner" d="M136 76v-8h8M182 68h8v8M190 102v8h-8M144 110h-8v-8"/>' +
        rect("v-tag", 135, 53, 72, 13, 3) + txt("v-tagt", 171, 62.4, "harsh braking", true);
      /* on-screen text and driver camera */
      o += '<circle class="v-rec" cx="14" cy="14" r="3"/>' + txt("v-t", 21, 17, "road view") + txt("v-tm", 11, 30, "00:14:08") +
        rect("v-inset", 238, 8, 74, 48, 6) + '<circle class="v-sil" cx="275" cy="23" r="7"/><path class="v-sil" d="M262 42q2-11 13-11t13 11z"/><path class="v-corner v-thin" d="M264 17v-4h4M282 13h4v4M286 29v4h-4M268 33h-4v-4"/>' + txt("v-tm", 275, 52, "driver cam", true);
      /* event timeline */
      for (x = 16; x <= 304; x += 8) { ticks += "M" + x + " 142v" + ((x - 16) % 48 ? 2.5 : 5); }
      o += '<rect class="v-tl" y="136" width="320" height="44"/><path class="v-sep" d="M0 136H320"/><path class="v-tick" d="' + ticks + '"/>' +
        rect("v-track", 16, 153, 288, 2, 1) + rect("v-ev", 36, 151, 24, 6, 3) + rect("v-on", 140, 151, 40, 6, 3) + rect("v-ev", 250, 151, 24, 6, 3) +
        txt("v-t", 48, 171, "acceleration", true) + txt("v-tb", 160, 171, "harsh braking", true) + txt("v-t", 262, 171, "cornering", true) +
        '<g class="' + (sweep ? "sweep" : "") + '"><path class="v-head" d="M' + px + ' 142v19"/><path class="v-headf" d="M' + (px - 3.5) + ' 139h7l-3.5 4.5z"/></g>';
      return frame(o, "Dashcam frame with an event tag and timeline");
    },
    transcript: function () {
      return W(wave([[0, 17, "v-a", "speaker 1"], [17, 31, "v-b", "speaker 2"], [31, 38, "v-b", "overlap"], [38, 46, "v-m", "[noise]"]],
        [["v-a", [38, 26, 52, 30, 44], 2], ["v-b", [24, 48, 34, 58]], ["v-a", [46, 30, 40]]]) + chip(236, 8, 72, "DTMF tone"), "Audio waveform with speaker, overlap and noise tags");
    },
    noise: function () {
      return W(wave([[0, 22, "v-a", "speech"], [22, 34, "v-m", "noise"], [34, 46, "v-a", "speech"]],
        [["v-a", [38, 26, 52, 30, 44], 2], ["v-a", [46, 30, 40]]]), "Audio waveform with speech and noise tags");
    },
    moderation: function () {
      /* [label, colour, first line width, second line width, flagged phrase start, flagged phrase width] */
      var items = [["hate speech", "v-r", 150, 118, 60, 46], ["PII", "v-b", 132, 140, 8, 40], ["med. misinfo", "v-p", 158, 104, 34, 52]], o = "";
      items.forEach(function (e, n) {
        var y = 12 + n * 46;
        o += rect("v-card", 12, y, 296, 40, 9) + '<circle class="v-av" cx="28" cy="' + (y + 20) + '" r="8"/>' +
          '<rect class="' + e[1] + '" x="' + (42 + e[4]) + '" y="' + (y + 9) + '" width="' + (e[5] + 4) + '" height="11" rx="3" opacity=".32"/>' +
          rect("v-m", 44, y + 12, e[2], 5, 2.5) + rect("v-m", 44, y + 23, e[3], 5, 2.5) +
          rect("v-chip", 212, y + 12, 88, 16, 8) + '<circle class="' + e[1] + '" cx="222" cy="' + (y + 20) + '" r="3"/>' + txt("v-tb", 261, y + 23, e[0], true);
      });
      return W(o + txt("v-tb", 16, 166, "3,700+ items reviewed"), "Text items with risk category labels");
    },
    voice: function () {
      var id = gid(), o = "<defs>" + linear(id, "v-s0", "v-s1", 1, 1) + "</defs>";
      ["pronunciation", "clarity", "tone", "overall quality"].forEach(function (t, n) {
        var y = 20 + n * 36, j, h;
        o += rect("v-card", 14, y, 170, 28, 14) + '<circle class="v-a" cx="28" cy="' + (y + 14) + '" r="8"/><path class="v-ck" d="M24 ' + (y + 14) + 'l3 3 6-6"/>' + txt("v-tb", 42, y + 17, t);
        for (j = 0; j < 8; j++) {
          h = 4 + Math.abs(Math.sin((n * 8 + j) * 1.3)) * 11;
          o += '<rect class="v-m eq" style="--k:' + (n * 8 + j) + '" x="' + (134 + j * 5) + '" y="' + n1(y + 14 - h / 2) + '" width="2.4" height="' + n1(h) + '" rx="1.2"/>';
        }
      });
      o += '<circle class="v-ring2" cx="252" cy="82" r="38"/><circle cx="252" cy="82" r="38" fill="none" stroke="url(#' + id + ')" stroke-width="7" stroke-linecap="round" transform="rotate(-90 252 82)"/>' +
        '<text x="252" y="88" text-anchor="middle" class="v-tb" style="font-size:18px">100%</text>' + txt("v-t", 252, 140, "guideline", true) + txt("v-t", 252, 152, "adherence", true);
      return W(o, "Voiceover criteria checklist");
    },
    context: function () {
      var o = "", P = function (x, lab) { return '<rect class="ctx-p" x="' + x + '" y="8" width="146" height="164" rx="10"/><text class="v-t" x="' + (x + 10) + '" y="24">' + lab + "</text>"; };
      o += P(10, "A · everyday talk") + P(164, "B · said in anger");
      o += '<path class="ctx-tone" d="M120 21q3-3 6.5 0t6.5 0t6.5 0t6.5 0"/><path class="ctx-tone ctx-hot" d="M272 21l3-5 4 10 4-9 3 7 4-8 3 9 3-4"/>'; /* calm and raised tone */
      o += '<rect class="ctx-b" x="20" y="34" width="92" height="22" rx="9"/><rect class="v-m" x="29" y="42" width="66" height="6" rx="3"/>';
      o += '<rect class="ctx-b" x="40" y="64" width="108" height="30" rx="9"/><rect class="v-m" x="48" y="76" width="30" height="6" rx="3"/>' +
        '<g class="ctx-wA"><rect class="ctx-chip" x="84" y="70" width="58" height="16" rx="8"/><text class="v-tc" x="113" y="81" text-anchor="middle">animal word</text></g>';
      o += '<rect class="ctx-b" x="20" y="102" width="74" height="20" rx="9"/><rect class="v-m" x="29" y="109" width="50" height="6" rx="3"/>';
      o += '<g class="ctx-tA"><rect class="ctx-ok" x="20" y="138" width="126" height="22" rx="11"/><path class="ctx-okc" d="M31 149l3 3 6-6"/><text class="v-tb" x="46" y="152">neutral · literal</text></g>';
      o += '<rect class="ctx-b" x="174" y="34" width="86" height="22" rx="9"/><rect class="v-m" x="183" y="42" width="60" height="6" rx="3"/>';
      o += '<rect class="ctx-b ctx-angry" x="186" y="64" width="116" height="30" rx="9"/><rect class="v-m" x="194" y="76" width="32" height="6" rx="3"/>' +
        '<g class="ctx-wB"><rect class="ctx-chip ctx-chipB" x="236" y="70" width="58" height="16" rx="8"/><text class="v-tc" x="265" y="81" text-anchor="middle">animal word</text></g>' +
        '<circle class="v-r" cx="300" cy="64" r="7"/><text x="300" y="67.5" text-anchor="middle" class="ctx-bang">!</text>';
      o += '<path class="ctx-arrow" d="M238 96C228 110 214 112 204 112"/><circle class="ctx-person" cx="194" cy="108" r="6"/><path class="ctx-person" d="M184 126c2-7 18-7 20 0"/>';
      o += '<g class="ctx-tB"><rect class="ctx-bad" x="174" y="138" width="128" height="22" rx="11"/><text class="ctx-badc" x="186" y="153">!</text><text class="v-tb" x="198" y="152">insult · targeted</text></g>';
      return W(o, "The same word labeled neutral in an everyday conversation and an insult when said in anger at a person");
    },
    dataset: function () {
      var id = gid(), hue = ["v-a", "v-b", "v-p", "v-b", "v-a", "v-p", "v-p", "v-a", "v-b"], i, x, y, o;
      o = '<defs><pattern id="' + id + '" width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><path class="v-hatch" d="M1 0V5"/></pattern></defs>';
      for (i = 0; i < 9; i++) {
        x = 16 + (i % 3) * 58; y = 18 + Math.floor(i / 3) * 46;
        o += rect("v-card", x, y, 52, 40, 6) + '<circle class="' + hue[i] + '" cx="' + (x + 11 + (i % 3) * 3) + '" cy="' + (y + 12) + '" r="5" opacity=".9"/>' +
          '<path class="' + hue[i] + '" d="M' + (x + 3) + " " + (y + 37) + 'l13-15 10 9 8-8 15 14z" opacity=".4"/>';
        if (i === 2 || i === 4 || i === 6) {
          o += rect("v-mark", x + 24, y + 8, 22, 24, 3) + '<rect x="' + (x + 24) + '" y="' + (y + 8) + '" width="22" height="24" rx="3" fill="url(#' + id + ')"/>' + rect("v-box", x + 22, y + 6, 26, 28);
        }
      }
      o += '<path class="v-ln" d="M196 80H226M220 74l6 6-6 6"/><text class="v-tb" x="262" y="82" text-anchor="middle" style="font-size:18px">1,000+</text>' +
        txt("v-t", 262, 96, "samples / week", true) + txt("v-t", 16, 170, "composited and masked");
      return W(o, "Grid of composite image tiles with masked regions");
    }
  };

  /* ---------- shared components ---------- */
  var p = C.profile, cats = C.work.categories, page = doc.body.getAttribute("data-page"), base = page === "home" ? "" : "index.html";
  function org(o) { return (C.orgs || {})[o] || {}; }
  function orgShort(o) { return org(o).short || o; }
  /* named: the logo carries the organisation's name for screen readers (where no visible text names it) */
  function logoTile(name, size, named) {
    var o = (C.orgs || {})[name];
    if (!o) { return named ? '<span class="sr">' + esc(name) + "</span>" : ""; }
    var cls = "lg lg--" + (size || "md") + (o.wide ? " lg--wide" : "");
    if (o.logo) { return '<span class="' + cls + '"><img src="' + esc(o.logo) + '" alt="' + (named ? esc(o.alt || name) : "") + '" loading="lazy" decoding="async"></span>'; }
    return '<span class="' + cls + ' lg--mono"' + (named ? ' role="img" aria-label="' + esc(name) + '"' : ' aria-hidden="true"') + ">" + esc(o.mono || name.charAt(0)) + "</span>";
  }
  /* "01 · Results" -> numbered label; the label is dropped when it repeats the heading */
  function kicker(eb, heading) {
    if (!eb) { return ""; }
    var m = /^(\d+)\s*·\s*(.+)$/.exec(eb);
    if (!m) { return '<p class="shead-k k">' + esc(eb) + "</p>"; }
    var same = heading && m[2].toLowerCase() === String(heading).toLowerCase();
    return '<p class="shead-k k"><b>' + esc(m[1]) + "</b>" + (same ? "" : '<span class="sr"> · </span><span>' + esc(m[2]) + "</span>") + "</p>";
  }
  function secHead(eb, h, sub) {
    return '<header class="shead reveal">' + kicker(eb, h) + "<div><h2>" + accent(h) + "</h2>" +(sub ? '<p class="sub">' + esc(sub) + "</p>" : "") + "</div></header>";
  }
  function photoH(sz, eager, decor) {
    var ph = p.photo;
    if (!ph) { return ""; }
    var b = ph.base, ws = ph.sizes, big = ws[ws.length - 1];
    function ss(ext) { return ws.map(function (w) { return b + "-" + w + "." + ext + " " + w + "w"; }).join(", "); }
    return '<picture><source type="image/webp" srcset="' + ss("webp") + '" sizes="' + sz + '"><img src="' + b + "-" + big + '.jpg" srcset="' + ss("jpg") + '" sizes="' + sz + '" width="' + big + '" height="' + big + '" alt="' + (decor ? "" : esc(ph.alt)) + '" style="object-position:' + esc(ph.position || "50% 20%") + '" ' + (eager ? 'fetchpriority="high"' : 'loading="lazy"') + ' decoding="async"></picture>';
  }
  var logoInner = '<span class="logo-m" aria-hidden="true">' + esc(p.short.charAt(0)) + BB + '</span><span class="logo-t">' + esc(p.short) + "<span>.</span></span>";

  function buildMenu() {
    var cur = curFile(), live = cats.filter(function (f) { return f.items.length; });
    $("#menu").innerHTML = C.nav.map(function (n) {
      var here = n.href === cur, cc = here ? ' cur" aria-current="page' : "";
      if (n.cta) { return '<a class="nav-cta" href="' + esc(n.href) + '">' + esc(n.label) + "</a>"; }
      if (n.dynamic === "projects" && live.length) {
        return '<div class="dd"><a class="nl' + cc + '" href="' + esc(n.href) + '">' + esc(n.label) + icon(IC.chev, "chev") + '</a><div class="dd-p">' + live.map(function (f) {
          return '<div class="dd-g">' + (live.length > 1 ? '<span class="k">' + esc(f.label) + "</span>" : "") + f.items.map(function (x) {
            return '<a class="dd-i" href="work.html#' + esc(f.id) + "/" + esc(x.id) + '">' + logoTile(x.org, "sm") + "<span><b>" + esc(x.title) + "</b><small>" + esc(orgShort(x.org)) + " · " + esc(x.type) + "</small></span></a>";
          }).join("") + "</div>";
        }).join("") + "</div></div>";
      }
      return '<a class="nl' + cc + '" href="' + esc(n.href) + '">' + esc(n.label) + "</a>";
    }).join("");
    $$("#menu > *").forEach(function (c, i) { c.style.setProperty("--i", i); });
  }
  $("#logo").innerHTML = logoInner;
  $("#logo").setAttribute("href", base + "#hero");
  $("#burger").innerHTML = icon(IC.menu, "i-menu") + icon(IC.close, "i-close");
  buildMenu();

  /* ---------- home ---------- */
  /* ---------- home hero ----------
     Text on the left. On the right the 3D ID card on a lanyard (js/lanyard.js): drag it or click to flip it. It is the only photo on the
     home page. With reduced motion, data saver, no WebGL or any error, the framed portrait stands in for it (never both).
     The grid lights up near the cursor; hovering the name shows an annotation frame around it. */
  var HX = C.hero || {};
  var LYH = page === "home" && p.photo && p.lanyard && p.lanyard.enabled && lanyardOK() ? p.lanyard : null;
  var hxGrab = function () {};
  function portraitH() {
    return '<div class="hx-float"><div class="hx-card"><div class="hx-frame"><div class="hx-ph">' + photoH("(min-width:1000px) 420px, 84vw", true) +
      '</div><span class="hx-glare" aria-hidden="true"></span></div><span class="hx-hi" aria-hidden="true">' + esc(HX.hello) + "</span></div></div>";
  }
  function heroH() {
    var roles = p.roles || [];
    var mainCtas = C.ctas.filter(function (c) { return c.primary || c.accent; });
    var linkCtas = C.ctas.filter(function (c) { return !(c.primary || c.accent); });
    var main = '<div class="hx-main"><p class="hero-k k">' + esc(p.location) + '</p><h1 class="hero-name">' + esc(p.name) + "</h1>" +
      (roles.length ? '<p class="hx-role"><span class="sr">' + esc(roles.join(", ")) + '</span><span class="hx-type" aria-hidden="true">' + esc(reduce ? roles.join(" · ") : roles[0]) + "</span></p>" : "") +
      '<p class="hero-tag">' + esc(p.tagline) + '</p><nav aria-label="Explore"><div class="hero-cta">' + mainCtas.map(function (c) {
        return '<a class="btn' + (c.primary ? " btn--pri" : "") + '" href="' + esc(c.href) + '">' + esc(c.label) + (c.primary ? ARROW : "") + "</a>";
      }).join("") + '</div><div class="hero-links">' + linkCtas.map(function (c) {
        return '<a href="' + esc(c.href) + '">' + esc(c.label) + '<span aria-hidden="true">→</span></a>';
      }).join("") + "</div></nav></div>";
    /* the card's place: a dashed outline the size of the card holds it until the card drops in */
    var id = LYH ? '<div class="ly hx-id" id="ly"><div class="ly-view"><span class="ly-ph" aria-hidden="true"></span><div class="ly-3d"></div></div><div class="ly-ui"><span class="ly-hint k">' +
      esc(LYH.hint) + '</span><button class="btn ly-flip" type="button" aria-pressed="false">' + esc(LYH.flipLabel) + "</button></div></div>" : (p.photo ? portraitH() : "");
    var fig = '<div class="hx-fig' + (LYH ? " hx-fig--ly" : "") + '">' + id + "</div>";
    return '<div class="hx" id="hx"><canvas class="hx-cells" aria-hidden="true"></canvas><div class="hx-shell"><div class="hx-stage">' + main + fig +
      '<div class="hx-ov" aria-hidden="true"></div></div></div></div>';
  }
  function heroCanvas() {
    var hx = $("#hx");
    if (!hx) { return; }
    var stage = $(".hx-stage", hx), ov = $(".hx-ov", hx), cells = $(".hx-cells", hx), name = $(".hero-name", hx), card = null, frame = null;
    var fine = window.matchMedia("(hover: hover) and (pointer: fine)").matches, sel = null, seen = true;
    hxGrab = function () { card = $(".hx-card", hx); frame = $(".hx-frame", hx); };
    hxGrab();
    function sz(w, h) { return Math.round(w) + " × " + Math.round(h) + " px"; }
    function offRect(el) {
      var x = 0, y = 0, e = el;
      while (e && e !== stage) { x += e.offsetLeft; y += e.offsetTop; e = e.offsetParent; }
      return { x: x, y: y, w: el.offsetWidth, h: el.offsetHeight };
    }
    function pos(el, r) { var st = el.style; st.left = r.x.toFixed(1) + "px"; st.top = r.y.toFixed(1) + "px"; st.width = r.w.toFixed(1) + "px"; st.height = r.h.toFixed(1) + "px"; }

    /* hovering the name snaps an annotation frame around it, with its tag and live size */
    function showSel() {
      var r = offRect(name);
      if (!sel) {
        sel = doc.createElement("div");
        sel.className = "hx-sel";
        sel.innerHTML = '<i></i><i></i><i></i><i></i><span class="hx-tag">' + esc(HX.nameTag) + '</span><span class="hx-sz"></span>';
        ov.appendChild(sel);
      }
      pos(sel, r);
      $(".hx-sz", sel).textContent = sz(r.w, r.h);
    }
    function hideSel() { if (sel) { sel.parentNode.removeChild(sel); sel = null; } }
    if (name && HX.nameTag) {
      name.addEventListener("pointerenter", function (e) { if (e.pointerType === "mouse") { showSel(); } });
      name.addEventListener("pointerleave", hideSel);
    }

    /* the grid lights up near the cursor and fades; the framed portrait (when it stands in for the card) tilts toward the mouse */
    var cctx = cells.getContext && cells.getContext("2d"), lit = {}, craf = 0, clast = 0, CS = 44, cdpr = 1;
    function accent() { return window.getComputedStyle(hx).getPropertyValue("--ac").trim() || "#6fe3a9"; }
    function sizeCells() {
      cdpr = Math.min(2, window.devicePixelRatio || 1);
      cells.width = Math.round(hx.offsetWidth * cdpr);
      cells.height = Math.round(hx.offsetHeight * cdpr);
    }
    function drawCells(t) {
      craf = 0;
      var dt = clast ? Math.min(64, t - clast) : 16, any = false, c = accent(), k, v, q;
      clast = t;
      cctx.setTransform(cdpr, 0, 0, cdpr, 0, 0);
      cctx.clearRect(0, 0, hx.offsetWidth, hx.offsetHeight);
      cctx.fillStyle = c;
      cctx.strokeStyle = c;
      cctx.lineWidth = 1;
      for (k in lit) {
        v = lit[k] -= dt / 1100;
        if (v <= 0) { delete lit[k]; continue; }
        any = true;
        q = k.split(",");
        cctx.globalAlpha = v * 0.13;
        cctx.fillRect(q[0] * CS + 1, q[1] * CS + 1, CS - 1, CS - 1);
        cctx.globalAlpha = v * 0.55;
        cctx.strokeRect(q[0] * CS + 0.5, q[1] * CS + 0.5, CS, CS);
      }
      if (any) { craf = requestAnimationFrame(drawCells); } else { clast = 0; }
    }
    function lightAt(x, y) {
      if (!cctx || !seen) { return; }
      var c0 = Math.floor(x / CS), r0 = Math.floor(y / CS), i, j, v, k;
      for (i = -2; i <= 2; i++) {
        for (j = -2; j <= 2; j++) {
          v = 1 - Math.hypot((c0 + i + 0.5) * CS - x, (r0 + j + 0.5) * CS - y) / (CS * 2.1);
          k = (c0 + i) + "," + (r0 + j);
          if (v > 0 && !(lit[k] >= v)) { lit[k] = v; }
        }
      }
      if (!craf) { craf = requestAnimationFrame(drawCells); }
    }
    var rx = 0, ry = 0, trx = 0, try2 = 0, traf = 0;
    function tilt() {
      traf = 0;
      if (!card) { return; }
      rx += (trx - rx) * 0.1;
      ry += (try2 - ry) * 0.1;
      card.style.setProperty("--rx", rx.toFixed(2) + "deg");
      card.style.setProperty("--ry", ry.toFixed(2) + "deg");
      if (Math.abs(trx - rx) > 0.02 || Math.abs(try2 - ry) > 0.02) { traf = requestAnimationFrame(tilt); }
    }
    if (fine && !reduce) {
      hx.addEventListener("pointermove", function (e) {
        if (e.pointerType !== "mouse") { return; }
        var hr = hx.getBoundingClientRect();
        lightAt(e.clientX - hr.left, e.clientY - hr.top);
        if (!card) { return; }
        var r = frame.getBoundingClientRect(), dx = (e.clientX - (r.left + r.width / 2)) / Math.max(r.width, 1), dy = (e.clientY - (r.top + r.height / 2)) / Math.max(r.height, 1);
        try2 = Math.max(-1, Math.min(1, dx / 1.6)) * 9;
        trx = -Math.max(-1, Math.min(1, dy / 1.6)) * 7;
        frame.style.setProperty("--gx", (50 + Math.max(-1, Math.min(1, dx)) * 50).toFixed(1) + "%");
        frame.style.setProperty("--gy", (50 + Math.max(-1, Math.min(1, dy)) * 50).toFixed(1) + "%");
        if (!traf) { traf = requestAnimationFrame(tilt); }
      }, { passive: true });
      hx.addEventListener("pointerleave", function () { trx = 0; try2 = 0; if (card && !traf) { traf = requestAnimationFrame(tilt); } });
    }

    /* the role line types itself out, one role after another */
    var typeEl = $(".hx-type", hx), roles = p.roles || [], ti = 0, tn = roles[0] ? roles[0].length : 0, tdel = false, tt = 0;
    function typeStep() {
      tt = 0;
      if (!seen || doc.hidden) { return; }
      var r = roles[ti];
      if (!tdel) {
        if (tn < r.length) { tn++; typeEl.textContent = r.slice(0, tn); tt = setTimeout(typeStep, 55); } else { tdel = true; tt = setTimeout(typeStep, 2000); }
      } else if (tn > 0) { tn--; typeEl.textContent = r.slice(0, tn); tt = setTimeout(typeStep, 26); } else { tdel = false; ti = (ti + 1) % roles.length; tt = setTimeout(typeStep, 320); }
    }
    function typing() { if (typeEl && !reduce && roles.length > 1 && !tt) { tt = setTimeout(typeStep, 900); } }

    /* animation stops off screen and in hidden tabs (the card pauses itself) */
    if ("IntersectionObserver" in window) {
      new IntersectionObserver(function (en) {
        seen = en[0].isIntersecting;
        hx.classList.toggle("is-idle", !seen);
        if (seen) { typing(); }
      }).observe(hx);
    }
    doc.addEventListener("visibilitychange", function () { if (!doc.hidden) { typing(); } });

    function layout() { if (cctx) { sizeCells(); } if (sel) { showSel(); } }
    if ("ResizeObserver" in window) { new ResizeObserver(layout).observe(hx); } else { window.addEventListener("resize", layout); }
    layout();
    typing();
  }
  /* "Worked with": the logos scroll slowly in a loop (paused on hover, on focus and while a menu is open; still with reduced motion).
     Each logo leads to the work done there: one project opens its case study, several projects open a small menu,
     no project but a role opens that role on the Experience page. The destinations are worked out from work.categories and experience.items. */
  function slug(t) { return String(t || "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, ""); }
  function clientWork(name) {
    var ps = [], roles = ((C.experience || {}).items || []).filter(function (r) { return r.org === name; });
    cats.forEach(function (f) { f.items.forEach(function (x) { if (x.org === name) { ps.push({ f: f, x: x }); } }); });
    return { ps: ps, roles: roles };
  }
  function clientsH() {
    var c = C.clients;
    if (!c) { return ""; }
    function item(x, i, clone) {
      var o = org(x), w = clientWork(x), mark = o.logo ? '<img src="' + esc(o.logo) + '" alt="" loading="lazy" decoding="async">' : '<span class="mono-mark">' + esc(o.mono || x.charAt(0)) + "</span>";
      var inner = '<span class="cl-logo' + (o.wide ? " wide" : "") + '" aria-hidden="true">' + mark + '</span><span class="k">' + esc(orgShort(x)) + "</span>", to, lbl, tag;
      var ti = clone ? ' tabindex="-1"' : "";
      if (w.ps.length === 1) {
        to = w.ps[0].x.label || w.ps[0].x.title;
        tag = '<a class="cl" href="work.html#' + esc(w.ps[0].f.id) + "/" + esc(w.ps[0].x.id) + '"' + ti + ' aria-label="' + esc(x + ": " + w.ps[0].x.title) + '">';
        return "<li>" + tag + inner + '<span class="cl-to">' + esc(to) + ' <i aria-hidden="true">→</i></span></a></li>';
      }
      if (w.ps.length > 1) {
        lbl = fill(c.projects, { n: w.ps.length });
        return '<li><button class="cl" type="button" data-o="' + i + '" aria-expanded="false" aria-controls="clpop"' + ti + ' aria-label="' + esc(x + ": " + lbl) + '">' + inner +
          '<span class="cl-to">' + esc(lbl) + ' <i aria-hidden="true">▾</i></span></button></li>';
      }
      if (w.roles.length) {
        return '<li><a class="cl" href="experience.html#x-' + esc(slug(x)) + '"' + ti + ' aria-label="' + esc(x + ": " + c.experience) + '">' + inner +
          '<span class="cl-to">' + esc(c.experience) + ' <i aria-hidden="true">→</i></span></a></li>';
      }
      return '<li><span class="cl cl--na">' + inner + "</span></li>";
    }
    var list = function (clone) { return '<ul class="logos"' + (clone ? ' aria-hidden="true"' : "") + ">" + c.items.map(function (x, i) { return item(x, i, clone); }).join("") + "</ul>"; };
    return wrap('<div class="clients reveal" id="clients"><div class="cl-head"><span class="k">' + esc(c.heading) + "</span>" + (c.hint ? '<p class="cl-hint">' + esc(c.hint) + "</p>" : "") + "</div>" +
      '<div class="cl-mq"><div class="cl-run">' + list(false) + list(true) + '</div></div><div class="cl-pop" id="clpop" role="group" hidden></div></div>');
  }
  function clients() {
    var box = $("#clients"), c = C.clients;
    if (!box) { return; }
    var mq = $(".cl-mq", box), pop = $(".cl-pop", box), open = null;
    /* off screen the loop stops */
    if ("IntersectionObserver" in window) {
      new IntersectionObserver(function (en) { box.classList.toggle("is-off", !en[0].isIntersecting); }).observe(box);
    }
    /* keyboard: while focus is in the strip it stands still at its start, so the focused logo is always in view */
    box.addEventListener("focusin", function (e) {
      var kbd = true;
      try { kbd = e.target.matches(":focus-visible"); } catch (er) {}
      if (kbd && mq.contains(e.target)) { box.classList.add("is-kbd"); }
    });
    box.addEventListener("focusout", function (e) {
      if (!e.relatedTarget || !box.contains(e.relatedTarget)) { box.classList.remove("is-kbd"); mq.scrollLeft = 0; }
    });
    function close(focus) {
      if (!open) { return; }
      var b = open;
      open = null;
      pop.hidden = true;
      box.classList.remove("is-paused");
      $$('.cl[aria-expanded="true"]', box).forEach(function (o) { o.setAttribute("aria-expanded", "false"); });
      if (focus) { (b.tabIndex < 0 ? $('.cl[data-o="' + b.getAttribute("data-o") + '"]', box) : b).focus({ preventScroll: true }); }
    }
    function show(b) {
      var name = c.items[+b.getAttribute("data-o")], w = clientWork(name);
      open = b;
      box.classList.add("is-paused");
      b.setAttribute("aria-expanded", "true");
      pop.setAttribute("aria-label", fill(c.menu, { org: name }));
      pop.innerHTML = '<p class="k">' + esc(fill(c.menu, { org: orgShort(name) })) + "</p>" + w.ps.map(function (e) {
        return '<a href="work.html#' + esc(e.f.id) + "/" + esc(e.x.id) + '"><b>' + esc(e.x.title) + "</b><span>" + esc([e.x.type, e.x.period].filter(Boolean).join(" · ")) + '</span><i aria-hidden="true">→</i></a>';
      }).join("");
      pop.hidden = false;
      var br = b.getBoundingClientRect(), cr = box.getBoundingClientRect(), pw = pop.offsetWidth;
      pop.style.left = Math.max(0, Math.min(cr.width - pw, br.left - cr.left + br.width / 2 - pw / 2)).toFixed(1) + "px";
      pop.style.top = (br.bottom - cr.top + 10).toFixed(1) + "px";
      var f = $("a", pop);
      if (f && b.tabIndex >= 0) { f.focus({ preventScroll: true }); }
    }
    box.addEventListener("click", function (e) {
      var b = e.target.closest("button.cl");
      if (!b) { return; }
      if (open === b) { close(true); return; }
      close(false);
      show(b);
    });
    doc.addEventListener("pointerdown", function (e) { if (open && !e.target.closest(".cl-pop,button.cl")) { close(false); } });
    doc.addEventListener("keydown", function (e) { if (open && e.key === "Escape") { close(true); } });
    pop.addEventListener("focusout", function (e) { if (open && e.relatedTarget && !pop.contains(e.relatedTarget) && e.relatedTarget !== open) { close(false); } });
    window.addEventListener("resize", function () { close(false); });
  }
  function countUp(el) {
    var raw = el.getAttribute("data-v"), m = /^(\D*)([\d,]+)(\D*)$/.exec(raw || "");
    if (!m || reduce) { return; }
    var num = parseInt(m[2].replace(/,/g, ""), 10), comma = m[2].indexOf(",") > -1, t0 = null, D = 1500;
    function fmt(v) { var s = String(Math.round(v)); return comma ? s.replace(/\B(?=(\d{3})+(?!\d))/g, ",") : s; }
    (function step(t) {
      if (t0 === null) { t0 = t; }
      var k = Math.min(1, (t - t0) / D);
      el.textContent = k < 1 ? m[1] + fmt(num * (1 - Math.pow(1 - k, 4))) + m[3] : raw;
      if (k < 1) { requestAnimationFrame(step); }
    })(performance.now());
  }

  /* ---------- home: project showcase ("Explore my work") ----------
     Left: logo, data type, title, summary, close-ups. Centre: the project's animated visual on a floating glass plate. Right: results, role,
     period, the project selector and the buttons. Every text block stacks all projects in one grid cell, so nothing moves when the project changes. */
  var SC = C.work.showcase || {};
  /* close-up areas of each illustration (x, y, width, height in its 320 × 180 drawing) */
  var CROP = {
    video: [[104, 44, 112, 70], [232, 4, 86, 54], [108, 128, 104, 65]],
    transcript: [[4, 96, 130, 81], [176, 46, 116, 73], [226, 64, 94, 59]],
    noise: [[8, 26, 148, 92], [144, 60, 100, 62], [4, 110, 160, 70]],
    voice: [[6, 12, 190, 148], [10, 14, 120, 75], [196, 36, 112, 124]],
    context: [[10, 8, 148, 92], [164, 8, 148, 92], [160, 92, 150, 94]],
    moderation: [[8, 8, 200, 90], [200, 8, 112, 70], [8, 140, 200, 40]],
    dataset: [[12, 14, 116, 72], [126, 12, 66, 41], [192, 52, 120, 75]]
  };
  var DTI = { video: IC.video, transcript: IC.audio, noise: IC.audio, voice: IC.mic, moderation: IC.text, context: IC.text, dataset: IC.image };
  function lineFrom(x, src) {
    var m = /^(steps|edges)(?:\.(\d+))?$/.exec(src || ""), l;
    if (!m) { return ""; }
    if (m[1] === "steps") { return (x.steps || x.highlights || [])[+(m[2] || 0)] || ""; }
    if (!x.edges) { return ""; }
    l = x.edges.list || [];
    return x.edges.title + ": " + (m[2] === undefined ? l.join(", ") : l[+m[2]] || "");
  }
  function scInfo(e) {
    var x = e.x, crops = CROP[x.visual] || CROP.video, cl = x.closeups || [], st = x.steps || x.highlights || [];
    return {
      label: x.label || x.title,
      word: String(x.word || (x.type || x.title || "").split(" ")[0]).toUpperCase(),
      shots: [0, 1, 2].map(function (k) {
        var c = cl[k];
        return { crop: crops[k], name: c && c.name ? c.name : (SC.closeup || "Close-up") + " " + (k + 1), line: (c && lineFrom(x, c.from)) || st[k] || x.summary || "" };
      })
    };
  }
  function vis(x, live) { return (V[x.visual] || V.video)(live); }
  /* the same illustration framed on one area; decorative where the label is given by its button */
  function cropSvg(x, c, label) {
    return vis(x, false).replace(/^<svg viewBox="0 0 320 180" role="img" aria-label="[^"]*"/, '<svg viewBox="' + c.join(" ") + '"' + (label ? ' role="img" aria-label="' + esc(label) + '"' : ' aria-hidden="true" focusable="false"'));
  }
  function fill(t, o) { return String(t || "").replace(/\{(\w+)\}/g, function (m, k) { return o[k] === undefined ? m : o[k]; }); }
  function showcaseH(list, start) {
    var info = list.map(scInfo);
    function on(i) { return i === start ? " on" : ""; }
    function stack(cls, fn) {
      return '<div class="sc-stack ' + cls + '">' + list.map(function (e, i) { return '<div class="sc-ly' + on(i) + '" data-i="' + i + '">' + fn(e.x, i) + "</div>"; }).join("") + "</div>";
    }
    var left = '<div class="sc-col sc-l">' +
      stack("sc-head", function (x) { return logoTile(x.org, "lg", true) + '<p class="sc-type k">' + esc(x.type) + '</p><h3 class="sc-t">' + esc(x.title) + "</h3>"; }) +
      stack("sc-sum", function (x) { return "<p>" + esc(x.summary || "") + "</p>"; }) +
      stack("sc-ths", function (x, i) {
        return '<div class="sc-thr">' + info[i].shots.map(function (s, k) {
          return '<button class="sc-th" type="button" data-g="' + (k + 1) + '" aria-label="' + esc(s.name + ": " + (SC.openGallery || "")) + '">' + cropSvg(x, s.crop) + '<span aria-hidden="true">' + esc(s.name) + "</span></button>";
        }).join("") + "</div>";
      }) + "</div>";
    var mid = '<div class="sc-c"><div class="sc-word" aria-hidden="true">' + info.map(function (f, i) { return '<span class="' + on(i).trim() + '">' + esc(f.word) + "</span>"; }).join("") + "</div>" +
      '<div class="sc-float"><div class="sc-tilt"><button class="sc-plates" type="button" aria-label="' + esc((SC.openGallery || "") + ": " + list[start].x.title) + '">' + list.map(function (e, i) {
        return '<span class="sc-plate"' + (i === start ? "" : " hidden") + '><span class="viz">' + vis(e.x, true) + "</span></span>";
      }).join("") + '</button><span class="sc-sweep" aria-hidden="true"><i></i></span></div></div>' +
      '<span class="sc-ill k">' + esc(SC.illustrative) + '</span><span class="sc-hint k" aria-hidden="true">' + esc(SC.inspect) + '</span><div class="sc-lens" aria-hidden="true" hidden></div></div>';
    var right = '<div class="sc-col sc-r">' +
      stack("sc-res", function (x) {
        var m = x.metrics || [];
        if (!m.length) { return ""; }
        return '<div class="sc-pills" role="group" aria-label="' + esc(SC.results) + '">' + m.map(function (q, k) {
          return '<button class="sc-pill" type="button" data-k="' + k + '" aria-pressed="' + (k === 0) + '">' + esc(q.l) + "</button>";
        }).join("") + '</div><p class="sc-num"><b' + (m[0].v.length > 8 ? ' class="is-word"' : "") + ">" + esc(m[0].v) + '</b></p><p class="sc-nl">' + esc(m[0].l) + "</p>";
      }) +
      stack("sc-meta", function (x) {
        return '<dl class="sc-dl">' + [[SC.role, x.role], [SC.period, x.period]].filter(function (r) { return r[1]; }).map(function (r) { return '<div><dt class="k">' + esc(r[0]) + "</dt><dd>" + esc(r[1]) + "</dd></div>"; }).join("") + "</dl>";
      }) +
      '<div class="sc-sel" role="group" aria-label="' + esc(SC.selector) + '">' + list.map(function (e, i) {
        return '<button class="sc-sb" type="button" data-i="' + i + '" aria-pressed="' + (i === start) + '" tabindex="' + (i === start ? 0 : -1) + '">' + icon(DTI[e.x.visual] || IC.qa) + "<span>" + esc(info[i].label) + "</span></button>";
      }).join("") + "</div>" +
      '<div class="sc-btns"><a class="btn btn--pri sc-go" href="work.html#' + esc(list[start].f.id) + "/" + esc(list[start].x.id) + '">' + esc(SC.view) + ARROW + "</a>" +
      (location.protocol === "file:" ? "" : '<button class="btn sc-copy" type="button"><span class="sc-ci">' + icon(IC.link) + "</span><span>" + esc(SC.copy) + "</span></button>") + "</div></div>";
    return '<div class="sc" id="sc"><p class="sr" id="sclive" aria-live="polite"></p>' + left + mid + right + "</div>";
  }
  var toastEl = null, toastT = 0;
  function toast(msg) {
    if (!toastEl) { return; }
    toastEl.innerHTML = icon(IC.check) + "<span>" + esc(msg) + "</span>";
    toastEl.classList.add("on");
    clearTimeout(toastT);
    toastT = setTimeout(function () { toastEl.classList.remove("on"); }, 2600);
  }
  function showcase(list, start) {
    var sc = $("#sc");
    if (!sc) { return; }
    var n = list.length, cur = start, info = list.map(scInfo), anims = [], seen = true, fine = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
    var live = $("#sclive", sc), plates = $$(".sc-plate", sc), words = $$(".sc-word span", sc), stacks = $$(".sc-stack", sc), sel = $$(".sc-sb", sc),
      go = $(".sc-go", sc), copy = $(".sc-copy", sc), pbtn = $(".sc-plates", sc), tl = $(".sc-tilt", sc), sweep = $(".sc-sweep i", sc), lens = $(".sc-lens", sc), cc = $(".sc-c", sc);
    toastEl = doc.createElement("div");
    toastEl.className = "toast";
    toastEl.setAttribute("role", "status");
    doc.body.appendChild(toastEl);
    function url(i) { return "work.html#" + list[i].f.id + "/" + list[i].x.id; }
    function say(t) { live.textContent = ""; setTimeout(function () { live.textContent = t; }, 30); }
    function apply(i) {
      sel.forEach(function (b, k) { b.setAttribute("aria-pressed", k === i ? "true" : "false"); b.tabIndex = k === i ? 0 : -1; });
      stacks.forEach(function (st) { [].forEach.call(st.children, function (l, k) { l.classList.toggle("on", k === i); }); });
      words.forEach(function (w, k) { w.className = k === i ? "on" : ""; });
      plates.forEach(function (pl, k) { pl.hidden = k !== i; });
      go.setAttribute("href", url(i));
      pbtn.setAttribute("aria-label", (SC.openGallery || "") + ": " + list[i].x.title);
    }
    function keep(a) { if (a) { anims.push(a); } return a; }
    var EASE = "cubic-bezier(.2,.75,.2,1)";
    /* about 0.7s: the old plate tilts up and out, the new one rises with a slight overshoot, the word slides past, a light sweeps the plate */
    function change(i, dir) {
      i = (i + n) % n;
      if (i === cur) { return; }
      var prev = cur;
      cur = i;
      dir = dir || (i > prev ? 1 : -1);
      anims.forEach(function (a) { try { a.cancel(); } catch (e) {} });
      anims = [];
      apply(i);
      say(fill(SC.live, { n: i + 1, total: n, title: list[i].x.title }));
      if (reduce || !plates[i].animate) { return; }
      var old = plates[prev], neu = plates[i];
      old.hidden = false;
      var out = keep(old.animate([{ transform: "none", opacity: 1 }, { transform: "translateY(-34px) rotateX(24deg) scale(.92)", opacity: 0 }], { duration: 300, easing: "cubic-bezier(.5,0,.75,0)", fill: "forwards" }));
      out.onfinish = function () { if (cur !== prev) { old.hidden = true; } out.cancel(); };
      keep(neu.animate([{ transform: "translateY(64px) rotateX(-16deg) scale(.95)", opacity: 0 }, { transform: "translateY(-7px) rotateX(2deg) scale(1.01)", opacity: 1, offset: 0.72 }, { transform: "none", opacity: 1 }], { duration: 560, delay: 150, easing: EASE, fill: "backwards" }));
      keep(words[prev].animate([{ transform: "none", opacity: 1 }, { transform: "translateX(" + (-dir * 18) + "%)", opacity: 0 }], { duration: 520, easing: EASE }));
      keep(words[i].animate([{ transform: "translateX(" + (dir * 18) + "%)", opacity: 0 }, { transform: "none", opacity: 1 }], { duration: 640, delay: 80, easing: EASE, fill: "backwards" }));
      keep(sweep.animate([{ transform: "translateX(-140%) skewX(-16deg)", opacity: 0 }, { opacity: 1, offset: 0.35 }, { transform: "translateX(240%) skewX(-16deg)", opacity: 0 }], { duration: 700, delay: 220, easing: "ease-in-out", fill: "backwards" }));
    }
    /* result pills: numbers roll up to the new value; words and ranges fade in */
    function roll(b, v) {
      var id = (b._r = (b._r || 0) + 1), m = /^(\D*)([\d,]+)(\D*)$/.exec(v);
      if (b._a) { try { b._a.cancel(); } catch (e) {} }
      b.classList.toggle("is-word", v.length > 8);
      b.textContent = v;
      if (reduce || !b.animate) { return; }
      if (!m) { b._a = b.animate([{ opacity: 0, transform: "translateY(8px)" }, { opacity: 1, transform: "none" }], { duration: 420, easing: EASE }); return; }
      var num = parseInt(m[2].replace(/,/g, ""), 10), comma = m[2].indexOf(",") > -1, t0 = performance.now();
      b._a = b.animate([{ transform: "translateY(55%)", opacity: 0 }, { transform: "none", opacity: 1 }], { duration: 460, easing: EASE });
      (function step(t) {
        if (b._r !== id) { return; }
        var k = Math.min(1, (t - t0) / 700), s = String(Math.round(num * (1 - Math.pow(1 - k, 3))));
        b.textContent = k < 1 ? m[1] + (comma ? s.replace(/\B(?=(\d{3})+(?!\d))/g, ",") : s) + m[3] : v;
        if (k < 1) { requestAnimationFrame(step); }
      })(t0);
    }
    function metric(pl) {
      var ly = pl.closest(".sc-ly"), x = list[+ly.getAttribute("data-i")].x, q = x.metrics[+pl.getAttribute("data-k")];
      $$(".sc-pill", ly).forEach(function (o) { o.setAttribute("aria-pressed", o === pl ? "true" : "false"); });
      $(".sc-nl", ly).textContent = q.l;
      roll($(".sc-num b", ly), q.v);
      say(q.v + " " + q.l);
    }
    function copyLink() {
      var x = list[cur].x, href = new URL(url(cur), location.href).href, ci = $(".sc-ci", copy);
      function done() {
        copy.classList.add("ok");
        ci.innerHTML = icon(IC.check);
        toast((SC.copied || "") + ": " + x.title);
        clearTimeout(copy._t);
        copy._t = setTimeout(function () { copy.classList.remove("ok"); ci.innerHTML = icon(IC.link); }, 1800);
      }
      function fallback() { var ta = doc.createElement("textarea"); ta.value = href; ta.setAttribute("readonly", ""); ta.style.cssText = "position:fixed;opacity:0"; doc.body.appendChild(ta); ta.select(); try { doc.execCommand("copy"); done(); } catch (e) {} doc.body.removeChild(ta); }
      if (navigator.clipboard && navigator.clipboard.writeText) { navigator.clipboard.writeText(href).then(done, fallback); } else { fallback(); }
    }
    var suppress = false;
    sc.addEventListener("click", function (e) {
      var t = e.target, b;
      if ((b = t.closest(".sc-pill"))) { metric(b); return; }
      if ((b = t.closest(".sc-sb"))) { change(+b.getAttribute("data-i")); return; }
      if ((b = t.closest(".sc-th"))) { gallery(+b.getAttribute("data-g"), b); return; }
      if (t.closest(".sc-copy")) { copyLink(); return; }
      if (t.closest(".sc-plates")) {
        if (suppress) { suppress = false; return; }
        gallery(0, pbtn);
      }
    });
    $(".sc-sel", sc).addEventListener("keydown", function (e) {
      var d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key], to = d ? cur + d : e.key === "Home" ? 0 : e.key === "End" ? n - 1 : null;
      if (to === null) { return; }
      e.preventDefault();
      change(to, d);
      sel[cur].focus();
      if (sel[cur].scrollIntoView && sel[0].parentNode.scrollWidth > sel[0].parentNode.clientWidth) { sel[cur].scrollIntoView({ block: "nearest", inline: "center", behavior: reduce ? "auto" : "smooth" }); }
    });

    /* the plate floats and tilts toward the mouse; holding the mouse opens a 2.2x magnifier; a sideways swipe changes project */
    var rx = 0, ry = 0, trx = 0, try2 = 0, traf = 0, hold = 0, lensOn = false, ZM = 2.2, down = null;
    function tilt() {
      traf = 0;
      rx += (trx - rx) * 0.1;
      ry += (try2 - ry) * 0.1;
      tl.style.setProperty("--rx", rx.toFixed(2) + "deg");
      tl.style.setProperty("--ry", ry.toFixed(2) + "deg");
      if (seen && (Math.abs(trx - rx) > 0.02 || Math.abs(try2 - ry) > 0.02)) { traf = requestAnimationFrame(tilt); }
    }
    function moveLens(e) {
      var svg = $("svg", lens), src = $("svg", plates[cur]);
      if (!svg || !src) { return; }
      var r = src.getBoundingClientRect(), c = cc.getBoundingClientRect(), R = lens.offsetWidth / 2;
      var x = Math.max(0, Math.min(r.width, e.clientX - r.left)), y = Math.max(0, Math.min(r.height, e.clientY - r.top));
      svg.style.width = (r.width * ZM).toFixed(1) + "px";
      svg.style.height = (r.height * ZM).toFixed(1) + "px";
      svg.style.transform = "translate(" + (R - x * ZM).toFixed(1) + "px," + (R - y * ZM).toFixed(1) + "px)";
      lens.style.left = (e.clientX - c.left).toFixed(1) + "px";
      lens.style.top = (e.clientY - c.top).toFixed(1) + "px";
    }
    function openLens(e) {
      lensOn = true;
      trx = try2 = rx = ry = 0;
      tilt();
      lens.innerHTML = "";
      lens.appendChild($("svg", plates[cur]).cloneNode(true));
      lens.hidden = false;
      moveLens(e);
      sc.classList.add("is-lens");
    }
    function closeLens() { clearTimeout(hold); if (lensOn) { lensOn = false; lens.hidden = true; lens.innerHTML = ""; sc.classList.remove("is-lens"); } }
    pbtn.addEventListener("pointerdown", function (e) {
      down = { x: e.clientX, y: e.clientY, t: e.pointerType };
      suppress = false;
      if (e.pointerType !== "mouse" || e.button !== 0) { return; }
      var ev = { clientX: e.clientX, clientY: e.clientY };
      clearTimeout(hold);
      hold = setTimeout(function () { openLens(ev); }, 240);
    });
    pbtn.addEventListener("pointermove", function (e) {
      if (lensOn) { moveLens(e); return; }
      if (down && down.t === "mouse" && Math.abs(e.clientX - down.x) + Math.abs(e.clientY - down.y) > 6) { clearTimeout(hold); }
    });
    function up(e) {
      var d = down;
      down = null;
      if (lensOn) { closeLens(); suppress = true; return; }
      clearTimeout(hold);
      if (!d || !e || d.t === "mouse") { return; }
      var dx = e.clientX - d.x, dy = e.clientY - d.y;
      if (Math.abs(dx) > 40 && Math.abs(dx) > 1.5 * Math.abs(dy)) { suppress = true; change(cur + (dx < 0 ? 1 : -1), dx < 0 ? 1 : -1); }
    }
    pbtn.addEventListener("pointerup", up);
    pbtn.addEventListener("pointercancel", function () { down = null; closeLens(); });
    pbtn.addEventListener("pointerleave", function () { if (lensOn) { closeLens(); suppress = false; } clearTimeout(hold); });
    pbtn.addEventListener("contextmenu", function (e) { if (lensOn) { e.preventDefault(); } });
    if (fine && !reduce) {
      cc.addEventListener("pointermove", function (e) {
        if (e.pointerType !== "mouse" || lensOn || !seen) { return; }
        var r = cc.getBoundingClientRect();
        try2 = ((e.clientX - r.left) / r.width - 0.5) * 14;
        trx = -((e.clientY - r.top) / r.height - 0.5) * 10;
        if (!traf) { traf = requestAnimationFrame(tilt); }
      }, { passive: true });
      cc.addEventListener("pointerleave", function () { trx = try2 = 0; if (!traf) { traf = requestAnimationFrame(tilt); } });
    }
    if ("IntersectionObserver" in window) {
      new IntersectionObserver(function (en) { seen = en[0].isIntersecting; sc.classList.toggle("is-off", !seen); if (!seen) { closeLens(); } }).observe(sc);
    }

    /* gallery: the full visual and the three close-ups, each with its caption. Arrow keys, Escape, focus kept inside and returned on close */
    var G = SC.gallery || {}, gal = null, gi = 0, gp = 0, opener = null;
    function slides() {
      var x = list[gp].x, f = info[gp], full = vis(x, true), alt = (/aria-label="([^"]*)"/.exec(full) || [])[1] || "";
      return [{ svg: full, name: G.full, line: alt }].concat(f.shots.map(function (s) { return { svg: cropSvg(x, s.crop, (SC.closeup || "") + ": " + s.name), name: s.name, line: s.line }; }));
    }
    function galShow(k) {
      var s = slides();
      gi = (k + s.length) % s.length;
      $(".gal-v", gal).innerHTML = s[gi].svg;
      $(".gal-cap b", gal).textContent = s[gi].name;
      $(".gal-cap span", gal).textContent = s[gi].line;
      $(".gal-c", gal).textContent = pad2(gi + 1) + " / " + pad2(s.length);
      $$(".gal-d", gal).forEach(function (d, j) { d.setAttribute("aria-current", j === gi ? "true" : "false"); });
    }
    function focusables() { return $$("button", gal).filter(function (b) { return b.offsetParent !== null; }); }
    function galBuild() {
      gal = doc.createElement("dialog");
      gal.className = "gal";
      gal.setAttribute("aria-labelledby", "galt");
      gal.innerHTML = '<div class="gal-in"><div class="gal-top"><div><p class="k gal-k"></p><h2 class="gal-t" id="galt"></h2></div><span class="k gal-c"></span>' +
        '<button class="icon-btn gal-x" type="button" aria-label="' + esc(G.close) + '">' + icon(IC.close) + '</button></div><figure class="gal-fig"><div class="viz gal-v"></div>' +
        '<figcaption class="gal-cap"><b class="k"></b><span></span></figcaption></figure><div class="gal-nav"><button class="btn gal-p" type="button"><span aria-hidden="true">←</span>' + esc(G.prev) +
        '</button><div class="gal-ds"></div><button class="btn gal-n" type="button">' + esc(G.next) + '<span aria-hidden="true">→</span></button></div></div>';
      doc.body.appendChild(gal);
      gal.addEventListener("click", function (e) {
        var t = e.target;
        if (t === gal || t.closest(".gal-x")) { galClose(); return; }
        if (t.closest(".gal-p")) { galShow(gi - 1); return; }
        if (t.closest(".gal-n")) { galShow(gi + 1); return; }
        var d = t.closest(".gal-d");
        if (d) { galShow(+d.getAttribute("data-j")); }
      });
      gal.addEventListener("keydown", function (e) {
        if (e.key === "ArrowLeft" || e.key === "ArrowRight") { e.preventDefault(); galShow(gi + (e.key === "ArrowRight" ? 1 : -1)); return; }
        if (e.key === "Escape") { e.preventDefault(); galClose(); return; }
        if (e.key === "Tab") {
          var f = focusables(), a = f.indexOf(doc.activeElement);
          if (e.shiftKey && a <= 0) { e.preventDefault(); f[f.length - 1].focus(); } else if (!e.shiftKey && a === f.length - 1) { e.preventDefault(); f[0].focus(); }
        }
      });
      gal.addEventListener("cancel", function (e) { e.preventDefault(); galClose(); });
    }
    function galClose() {
      if (!gal || !gal.hasAttribute("open")) { return; }
      if (gal.close) { gal.close(); } else { gal.removeAttribute("open"); }
      doc.body.classList.remove("gal-open");
      $(".gal-v", gal).innerHTML = "";
      if (opener && opener.focus) { opener.focus({ preventScroll: true }); }
    }
    function gallery(k, from) {
      if (!gal) { galBuild(); }
      opener = from || doc.activeElement;
      gp = cur;
      var x = list[gp].x, s = slides();
      $(".gal-k", gal).textContent = x.type + " · " + (SC.illustrative || "");
      $(".gal-t", gal).textContent = x.title;
      $(".gal-ds", gal).innerHTML = s.map(function (q, j) { return '<button class="gal-d" type="button" data-j="' + j + '" aria-label="' + esc(q.name) + '"></button>'; }).join("");
      galShow(k);
      if (gal.showModal) { gal.showModal(); } else { gal.setAttribute("open", ""); }
      doc.body.classList.add("gal-open");
      $(".gal-n", gal).focus();
    }
  }

  /* "What I annotate" bento: card borders light up near the cursor (neighbouring cards too), a spotlight follows it
     inside the card (the shared --mx/--my effect), and a click sends a ring of light across the grid.
     Light needs a mouse; taps still send the ring; reduced motion turns the ring off. */
  function bento() {
    var b = $(".bento"), sec = $("#focus");
    if (!b || !sec) { return; }
    var cards = $$(".focus > li", b), fx = $(".bento-fx", b), R = 260, px = 0, py = 0, raf = 0;
    function paint() {
      raf = 0;
      cards.forEach(function (c) {
        var r = c.getBoundingClientRect(), dx = Math.max(r.left - px, 0, px - r.right), dy = Math.max(r.top - py, 0, py - r.bottom);
        c.style.setProperty("--mx", (px - r.left).toFixed(1) + "px");
        c.style.setProperty("--my", (py - r.top).toFixed(1) + "px");
        c.style.setProperty("--o", Math.max(0, 1 - Math.sqrt(dx * dx + dy * dy) / R).toFixed(3));
      });
    }
    if (window.matchMedia("(hover: hover) and (pointer: fine)").matches) {
      sec.addEventListener("pointermove", function (e) { px = e.clientX; py = e.clientY; if (!raf) { raf = requestAnimationFrame(paint); } }, { passive: true });
      sec.addEventListener("pointerleave", function () { cancelAnimationFrame(raf); raf = 0; cards.forEach(function (c) { c.style.setProperty("--o", "0"); }); });
    }
    if (reduce || !fx) { return; }
    b.addEventListener("click", function (e) {
      var r = b.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top, w = r.width, h = r.height;
      var d = 2 * Math.max(Math.hypot(x, y), Math.hypot(w - x, y), Math.hypot(x, h - y), Math.hypot(w - x, h - y));
      var ring = doc.createElement("i");
      ring.style.cssText = "left:" + x.toFixed(1) + "px;top:" + y.toFixed(1) + "px;--d:" + Math.round(d) + "px";
      fx.appendChild(ring);
      setTimeout(function () { if (ring.parentNode) { ring.parentNode.removeChild(ring); } }, 1600);
    });
  }

  /* scripts loaded on demand (each once, shared by the ID card and the AI data factory), the site's fonts and waiting for them */
  var needs = {};
  function need(src) {
    return needs[src] || (needs[src] = new Promise(function (ok, no) { var s = doc.createElement("script"); s.src = src; s.async = true; s.onload = ok; s.onerror = no; doc.head.appendChild(s); }));
  }
  function siteFonts() {
    var cs = window.getComputedStyle(root);
    return { serif: cs.getPropertyValue("--serif").trim(), sans: cs.getPropertyValue("--sans").trim(), mono: cs.getPropertyValue("--mono").trim() };
  }
  function fontsReady(list) {
    if (!doc.fonts || !doc.fonts.load) { return Promise.resolve(); }
    var all = Promise.all(list.map(function (f) { return doc.fonts.load(f); })).then(function () { return doc.fonts.ready; });
    return Promise.race([all, new Promise(function (ok) { setTimeout(ok, 3000); })]).catch(function () {});
  }

  /* Hero: the 3D ID card on a lanyard. js/lanyard.js and the card photo start loading straight away and the card drops in when the
     hero is on screen. With reduced motion, data saver, no WebGL or any error, the framed portrait takes its place. */
  function lanyardOK() {
    function glOK() {
      try {
        var c = doc.createElement("canvas"), gl = c.getContext("webgl2") || c.getContext("webgl"), lose = gl && gl.getExtension("WEBGL_lose_context");
        if (lose) { lose.loseContext(); }
        return !!gl;
      } catch (e) { return false; }
    }
    var cn = navigator.connection;
    return !(reduce || (cn && cn.saveData) || !("IntersectionObserver" in window) || !("ResizeObserver" in window) || !window.Promise || !glOK());
  }
  /* recolours the ID card's band (set by lanyard() once the card is up; the AI data factory's switch calls it) */
  var lyTint = function () {};
  function lanyard() {
    var st = $("#ly"), LY = p.lanyard;
    if (!st || !LY) { return; }
    var box = $(".ly-3d", st), btn = $(".ly-flip", st), ctl = null, loading = null, dead = false;
    st.classList.add("ly--on"); /* keeps room for the hint and button, so nothing moves when the card appears */
    var F = siteFonts();
    function load() {
      return loading || (loading = Promise.all([window.SanjidLanyard ? 0 : need("js/lanyard.js"), window.LANYARD_PHOTO ? 0 : need("assets/lanyard-photo.js")]));
    }
    function fonts() { return fontsReady(["400 88px " + F.serif, "500 38px " + F.sans, "600 56px " + F.sans, "500 40px " + F.mono]); }
    function photo() {
      return new Promise(function (ok, no) { var i = new Image(); i.onload = function () { ok(i); }; i.onerror = no; i.src = window.LANYARD_PHOTO; });
    }
    /* the card cannot run: the framed portrait takes its place, so there is still exactly one photo */
    function fallback() {
      if (dead) { return; }
      dead = true;
      if (ctl) { var c = ctl; ctl = null; try { c.destroy(); } catch (e) {} }
      var fig = st.parentNode;
      if (!fig) { return; }
      fig.classList.remove("hx-fig--ly");
      st.insertAdjacentHTML("afterend", p.photo ? portraitH() : "");
      fig.removeChild(st);
      hxGrab();
    }
    function go() {
      load().then(function () {
        if (!window.SanjidLanyard || !window.LANYARD_PHOTO) { throw new Error("lanyard files missing"); }
        return Promise.all([photo(), fonts()]);
      }).then(function (r) {
        if (dead) { return; }
        var S = LY.settings || {}, arts = {}, shown = "";
        /* the band takes the colour of the data: LY.band.colors with good data, LY.band.badColors with bad data */
        function paint(m) {
          m = m === "bad" && LY.band.badColors ? "bad" : "good";
          shown = m;
          return arts[m] || (arts[m] = window.SanjidLanyard.art({ photo: r[0], name: LY.front.name, title: LY.front.title, wordmark: LY.back.wordmark, rows: LY.back.rows,
            band: m === "bad" ? LY.band.badColors : LY.band.colors, bandText: LY.band.text, cardColor: S.cardColor, fonts: F }, S.cornerRadius));
        }
        function images(a) { return Object.assign({}, S, { frontImage: a.front, backImage: a.back, strapImage: a.strap }); }
        var art = paint(root.getAttribute("data-dq"));
        lyTint = function (m) {
          if (!ctl || dead || (m === "bad" && LY.band.badColors ? "bad" : "good") === shown) { return; }
          ctl.update(images(paint(m)));
        };
        ctl = window.SanjidLanyard.mount(box, images(art), {
          onReady: function () {
            if (dead) { return; }
            box.setAttribute("role", "img");
            box.setAttribute("aria-label", LY.alt);
            st.classList.add("is-3d");
          },
          onFlip: function (back) { btn.setAttribute("aria-pressed", back ? "true" : "false"); },
          onError: fallback
        });
        if (!ctl) { fallback(); }
      }).catch(fallback);
    }
    btn.addEventListener("click", function () { if (ctl) { ctl.flip(); } });
    load().catch(function () {});
    var seen = new IntersectionObserver(function (en) {
      if (en[0].isIntersecting) { seen.disconnect(); go(); }
    }, { threshold: 0.2 });
    seen.observe(st);
  }

  /* ---------- AI data factory (home, right under the hero) ----------
     The same raw files go through the same machine with good or with bad labels. The cards are the projects in work that have a
     "factory" entry, the check lights are process.steps and the plate shows hero.facts, so the section follows content.js.
     The 3D scene (js/factory.js, on the three.js copy in js/lanyard.js) loads when the section comes near. With reduced motion,
     data saver, no WebGL or any error, a still drawing of the five stations stays, with the same switch and results panel. */
  var DF_ICON = { road: "video", overlap: "audio", wave: "audio", noise: "audio", chat: "text", face: "image" };
  function factoryCards() {
    var out = [];
    cats.forEach(function (f) {
      f.items.forEach(function (x) {
        var y = x.factory;
        if (y && y.art) { out.push({ id: x.id, title: x.title, label: x.label || x.title, href: "work.html#" + f.id + "/" + x.id, art: y.art, good: y.good, bad: y.bad, right: y.right, wrong: y.wrong }); }
      });
    });
    return out.slice(0, 12); /* the belt holds at most 12 cards */
  }
  function dfSvg(L, X, steps) {
    var S = X.scene || {}, cx = [110, 300, 500, 700, 890], o = "", i;
    function both(g, b) { return '<g class="df-g">' + g + '</g><g class="df-b">' + b + "</g>"; }
    function tk(x, y, s, c) { return '<path class="df-tk' + (c ? " " + c : "") + '" d="M' + n1(x - s * 0.42) + " " + n1(y) + "l" + n1(s * 0.3) + " " + n1(s * 0.3) + "l" + n1(s * 0.57) + " " + n1(-s * 0.64) + '"/>'; }
    function xx(x, y, s, c) { var h = s * 0.34; return '<path class="df-xx' + (c ? " " + c : "") + '" d="M' + n1(x - h) + " " + n1(y - h) + "l" + n1(2 * h) + " " + n1(2 * h) + "M" + n1(x + h) + " " + n1(y - h) + "l" + n1(-2 * h) + " " + n1(2 * h) + '"/>'; }
    function dot(c, x, y, r) { return '<circle class="' + c + '" cx="' + n1(x) + '" cy="' + n1(y) + '" r="' + r + '"/>'; }
    function q(x, y) { return dot("df-qc", x, y, 5.5) + txt("df-qt", x, y + 3, "?", true); }
    /* a file: its picture, the label box (tight or off target) and the tag */
    function file(x, y, inner) { return rect("df-card", x, y, 34, 44, 4) + '<rect class="df-cart" x="' + (x + 4) + '" y="' + (y + 4) + '" width="26" height="22" rx="2"/>' + (inner || ""); }
    function boxAt(x, y, d) { return '<path class="df-cbb" d="M' + (x + 6 + d) + " " + (y + 10 + d) + "v-4h4M" + (x + 28 + d) + " " + (y + 10 + d) + "v-4h-4M" + (x + 6 + d) + " " + (y + 20 + d) + "v4h4M" + (x + 28 + d) + " " + (y + 20 + d) + "v4h-4" + '"/>'; }
    function lab(x, y) { return both(boxAt(x, y, 0) + rect("df-cl", x + 4, y + 30, 26, 9, 4), boxAt(x, y, 6) + rect("df-cl", x + 4, y + 30, 26, 9, 4)); }
    o += '<rect class="df-pl" x="16" y="314" width="968" height="70" rx="18"/><rect class="df-pl2" x="24" y="314" width="952" height="8" rx="4"/>';
    /* the train-test zone under stations 3 and 4 */
    o += '<rect class="df-zone" x="404" y="26" width="392" height="304" rx="18"/>' + txt("df-zt", 420, 44, esc(String(S.zone || "").toUpperCase()));
    /* 1 raw data: files wait in the inbox on top, the screen lists kinds of files with no label */
    o += rect("df-gr", 40, 110, 140, 176, 10) + rect("df-scr", 52, 124, 116, 136, 6) + rect("df-dark", 50, 98, 120, 12, 4);
    for (i = 0; i < 4; i++) { o += rect("df-r1", 60, 132 + i * 32, 100, 24, 5) + rect("df-nolab", 108, 138 + i * 32, 44, 12, 6); }
    [64, 86, 108].forEach(function (x, k) { o += rect("df-card", x, 58 - k * 2, 28, 40 + k * 2, 4) + q(x + 14, 76); });
    /* 2 annotation and QA: the label head on the left, the scanner on the right, one light per process step */
    o += rect("df-gr", 236, 88, 10, 124, 3) + rect("df-gr", 354, 88, 10, 124, 3) + rect("df-gr", 228, 80, 144, 16, 5) +
      rect("df-dark", 250, 96, 26, 26, 5) + '<path class="df-beam" d="M263 122V246"/>' + rect("df-dark", 320, 96, 36, 12, 4) +
      both('<rect class="df-sheet" x="324" y="108" width="28" height="138"/>', "") + rect("df-ivory", 230, 208, 140, 78, 10);
    var dots = "", off = "";
    for (i = 0; i < steps; i++) { var lx = steps === 1 ? 300 : 248 + i * 104 / (steps - 1); dots += '<circle class="df-led" cx="' + n1(lx) + '" cy="230" r="6"/>'; off += '<circle class="df-led0" cx="' + n1(lx) + '" cy="230" r="6"/>'; }
    o += both(dots + rect("df-badge", 236, 36, 128, 32, 16) + tk(258, 52, 18) + txt("df-bt", 312, 57, esc(String((S.badge || {}).good || "").toUpperCase()), true),
      off + '<rect class="df-badge0" x="237" y="37" width="126" height="30" rx="15"/>' + xx(258, 52, 16) + txt("df-bt0", 312, 57, esc(String((S.badge || {}).bad || "").toUpperCase()), true));
    /* 3 train: the AI model, a small network; the same links light up with good data, scattered ones with bad data */
    o += rect("df-ivory", 430, 40, 140, 98, 8) + rect("df-scr", 437, 47, 126, 84, 5) + rect("df-chr", 497, 138, 6, 70, 3) +
      rect("df-gr", 432, 206, 136, 80, 10) + rect("df-scr", 444, 218, 112, 56, 5);
    var NXs = [466, 500, 534], NY = [[66, 89, 112], [58, 78, 98, 118], [78, 100]], lk = "", lg = "", lb = "", nd = "", nb = "", k = 0;
    for (var l = 0; l < 2; l++) {
      NY[l].forEach(function (ya, ia) {
        NY[l + 1].forEach(function (yb, ib) {
          var d = "M" + NXs[l] + " " + ya + "L" + NXs[l + 1] + " " + yb, pat = l === 0 ? ib % 3 === ia : ib === (ia < 2 ? 0 : 1);
          lk += '<path class="df-lk" d="' + d + '"/>';
          if (pat) { lg += '<path class="df-lk1" d="' + d + '"/>'; }
          if ([1, 4, 6, 9, 13, 17].indexOf(k) >= 0) { lb += '<path class="df-lk2" d="' + d + '"/>'; }
          k++;
        });
      });
    }
    NY.forEach(function (col, l2) { col.forEach(function (y, n) { nd += dot("df-node1", NXs[l2], y, 5); nb += dot((n + l2) % 2 ? "df-node2" : "df-node", NXs[l2], y, 5); }); });
    o += lk + both(lg + nd, lb + nb);
    o += both('<path class="df-crv" d="M450 226C470 258 486 264 506 266S540 268 550 268"/>',
      '<path class="df-crv" d="M450 246L458 232L465 258L473 238L480 262L489 228L497 252L505 236L513 264L522 240L530 256L538 230L546 250L552 242"/>');
    /* 4 test: a new example, the AI's guess beside the correct answer, the verdict; one mark per file tested */
    o += rect("df-chr", 685, 178, 6, 34, 3) + rect("df-gr", 624, 82, 128, 96, 8) + rect("df-scr", 631, 89, 114, 82, 5) + rect("df-r1", 638, 100, 38, 48, 4) +
      rect("df-ln2", 684, 104, 44, 6, 3) + rect("df-ln2", 684, 124, 34, 6, 3) + rect("df-ivory", 632, 212, 136, 74, 10);
    o += both(dot("df-okc", 726, 152, 12) + tk(726, 152, 14, "df-tkd") + tk(668, 244, 13) + tk(692, 244, 13) + tk(716, 244, 13),
      dot("df-noc", 726, 152, 12) + xx(726, 152, 13, "df-tkd") + xx(668, 244, 12) + xx(692, 244, 12) + xx(716, 244, 12));
    /* 5 AI output: the answer in a bubble with its verdict, and the AI built from blocks */
    o += rect("df-chr", 852, 200, 6, 30, 3) + rect("df-ivory", 800, 104, 112, 100, 8) + rect("df-scr2", 808, 112, 96, 84, 5) + rect("df-r1", 814, 122, 30, 26, 4) +
      '<path class="df-bub" d="M854 128h40a6 6 0 0 1 6 6v28a6 6 0 0 1-6 6h-30l-10 10v-10a6 6 0 0 1-6-6v-28a6 6 0 0 1 6-6z"/>' +
      rect("df-ln", 856, 140, 34, 6, 3) + rect("df-ln", 856, 152, 24, 6, 3) + rect("df-gr", 790, 226, 128, 60, 10) + '<ellipse class="df-pod" cx="950" cy="282" rx="30" ry="7"/>';
    var gb = "", bb = "";
    for (k = 0; k < 6; k++) {
      var bx = 934 + (k % 2) * 18, by = 262 - Math.floor(k / 2) * 18;
      gb += rect("df-blk", bx, by, 16, 16, 3);
      if (k !== 3) { bb += '<rect class="df-blk0" x="' + (bx + [2, -3, 4, 0, -4, 3][k]) + '" y="' + (by - [0, 2, 3, 0, 6, 8][k]) + '" width="16" height="16" rx="3" transform="rotate(' + [8, -14, 18, 0, -22, 12][k] + " " + (bx + 8) + " " + (by + 8) + ')"/>'; }
    }
    o += both(dot("df-okc", 898, 128, 9) + tk(898, 128, 10, "df-tkd") + gb + '<circle class="df-core" cx="951" cy="198" r="7"/>',
      dot("df-noc", 898, 128, 9) + xx(898, 128, 9, "df-tkd") + bb + '<circle class="df-core0" cx="951" cy="192" r="6"/>');
    /* the belt: a file with no label, one being labelled, one checked, one on its way to the test */
    o += rect("df-belt", 36, 290, 928, 22, 11) + '<path class="df-lit" d="M50 301H950"/>';
    [228, 412, 612, 780].forEach(function (x) { o += '<path class="df-chev" d="M' + x + " 296l6 5-6 5" + '"/>'; });
    o += file(188, 248, rect("df-nolab", 192, 278, 26, 9, 4) + q(205, 282));
    o += file(246, 248, lab(246, 248));
    o += file(322, 248, lab(322, 248) + both(dot("df-stp", 350, 254, 8) + tk(350, 254, 9), '<rect class="df-nc" x="318" y="262" width="42" height="10" rx="2"/>'));
    o += file(582, 248, lab(582, 248) + both(dot("df-okc", 612, 252, 7) + tk(612, 252, 8, "df-tkd"), dot("df-noc", 612, 252, 7) + xx(612, 252, 7, "df-tkd")));
    /* station numbers on the plate */
    cx.forEach(function (x, n) { o += '<g class="df-s" data-i="' + n + '"><rect class="df-glow" x="' + (x - 78) + '" y="282" width="156" height="5" rx="2.5"/><rect class="df-plq" x="' + (x - 26) + '" y="334" width="52" height="28" rx="7"/>' + txt("df-num", x, 354, pad2(n + 1), true) + "</g>"; });
    return '<svg class="df-svg" viewBox="0 22 1000 368" aria-hidden="true" focusable="false" xmlns="http://www.w3.org/2000/svg">' + o + "</svg>";
  }
  /* station icons for the flow strip (24px line icons) */
  var DF_ST_IC = [
    '<path d="M4 13l2.2-7h11.6l2.2 7v5H4z"/><path d="M4 13h5l1 2h4l1-2h5"/>',
    '<path d="M3.5 11.5V4.5h7l9 9-7 7z"/><circle cx="7.6" cy="8.4" r="1.4"/>',
    '<circle cx="12" cy="12" r="2.6"/><ellipse cx="12" cy="12" rx="9" ry="3.8"/><ellipse cx="12" cy="12" rx="3.8" ry="9"/>',
    '<rect x="5" y="4.5" width="14" height="16" rx="2"/><path d="M9 4.5V3h6v1.5M9 13l2 2 4-4.5"/>',
    '<path d="M4 5h16v11H10l-5 4v-4H4z"/><path d="M8 9.5h8M8 12.5h5"/>'
  ];
  var DF_FIX = '<path d="M5 12a7 7 0 1 0 2.1-5"/><path d="M4 4v4h4"/>';
  function factoryH(L) {
    var X = C.factory, R = X.results, St = X.stations, H = X.modeHints || {}, G = X.legend || {}, steps = (C.process && C.process.steps || []).length || 5;
    var sw = '<div class="df-sw" role="group" aria-label="' + esc(X.switchLabel) + '">' + ["good", "bad"].map(function (m) {
      return '<button class="df-m df-m--' + m + '" type="button" data-m="' + m + '" aria-pressed="' + (m === "good") + '"><span class="df-mi">' + icon(m === "good" ? IC.check : IC.close) + '</span><span class="df-mt"><b>' +
        esc(X.modes[m]) + "</b>" + (H[m] ? "<small>" + esc(H[m]) + "</small>" : "") + "</span></button>";
    }).join("") + "</div>";
    function row(m) {
      return '<div class="df-row df-row--' + m + '"><p class="df-rh">' + icon(m === "good" ? IC.check : IC.close) + esc(R[m]) + '</p><dl><div><dt class="k">' + esc(R.label) + '</dt><dd class="df-' + m + '-l"></dd></div><div><dt class="k">' +
        esc(R.answer) + '</dt><dd class="df-' + m + '-a"></dd></div></dl></div>';
    }
    var legend = '<ul class="df-legend" aria-label="' + esc(G.label || "") + '">' +
      '<li><i class="df-sg df-sg--q">?</i>' + esc(G.none || "") + '</li><li><i class="df-sg df-sg--d"><b></b><b></b><b></b></i>' + esc(G.working || "") + "</li>" +
      '<li><i class="df-sg df-sg--r">' + icon(IC.check) + "</i>" + esc(G.right) + '</li><li><i class="df-sg df-sg--w">' + icon(IC.close) + "</i>" + esc(G.wrong) + "</li>" +
      '<li><i class="df-sg df-sg--f">' + icon(DF_FIX) + "</i>" + esc(G.fixed) + '</li><li><i class="df-sg df-sg--b"><b></b></i>' + esc(G.block) + "</li></ul>";
    var meter = '<div class="df-meter" aria-hidden="true"><span class="df-mk">' + esc((X.meter || {}).label || "AI") + '</span><span class="df-blocks">' +
      L.map(function (c, n) { return '<i style="--r:' + [-12, 9, -6, 14, -10, 7, -14, 11, -5, 13, -9, 6][n] + 'deg"' + (n % 5 === 3 ? ' class="df-gap"' : "") + "></i>"; }).join("") + '</span><span class="df-mtx"></span></div>';
    var pins = '<div class="df-pins" aria-hidden="true">' + St.map(function (st, n) {
      return '<span class="df-pin" data-i="' + n + '"><b>' + pad2(n + 1) + '</b><span class="df-pn">' + esc(st.name) + '</span><span class="df-pv"></span><span class="df-pd"><i></i><i></i><i></i></span><i class="df-ps"></i></span>';
    }).join("") + "</div>";
    /* the chip of the followed file: its kind, name and tag */
    var chip = '<div class="df-chip is-off" aria-hidden="true"><span class="df-ci"></span><b class="df-cf"></b><span class="df-ctg"><i class="df-sg"></i><span class="df-ctt"></span></span></div>';
    var follow = '<p class="df-follow"><span class="df-fw" aria-hidden="true"></span><span class="k">' + esc(X.following || "") + '</span><b class="df-fn"></b></p>';
    var flow = '<ol class="df-flow" aria-label="' + esc(X.stationsLabel) + '">' + St.map(function (st, n) {
      return '<li><button class="df-st" type="button" data-i="' + n + '" aria-pressed="false" aria-describedby="df-sx' + n + '">' +
        '<span class="df-sh"><span class="df-sn">' + pad2(n + 1) + '</span><span class="df-si" aria-hidden="true">' + icon(DF_ST_IC[n] || DF_ST_IC[0]) + '</span></span>' +
        '<span class="df-sm">' + esc(st.name) + '</span><span class="df-ss"><i class="df-sg" aria-hidden="true"></i><span class="df-sst"></span></span><span class="df-pb" aria-hidden="true"><i></i></span>' + BB +
        '</button><span class="sr" id="df-sx' + n + '">' + esc(st.text) + "</span>" + (n < St.length - 1 ? '<span class="df-arr" aria-hidden="true"><i></i></span>' : "") + "</li>";
    }).join("") + "</ol>";
    return wrap(
      '<header class="df-top reveal"><div class="df-intro">' + kicker(X.eyebrow, X.heading) + "<h2>" + accent(X.heading) + '</h2><p class="sub">' + esc(X.intro) + "</p></div>" +
        '<div class="df-pick"><p class="k df-choose"><span class="df-try" aria-hidden="true"></span>' + esc(X.choose || X.switchLabel) + "</p>" + sw +
        '<p class="df-line"><span class="df-li" aria-hidden="true"></span><span class="df-lt"></span></p></div></header>' +
      '<div class="df reveal" id="df" data-mode="good">' +
        '<div class="df-bar"><p class="df-now"><span class="df-li" aria-hidden="true"></span><span class="k">' + esc(X.now || "") + '</span><b class="df-nt"></b></p>' + legend +
          '<div class="df-ctl"><button class="btn df-pause" type="button" aria-pressed="false"><span class="df-pi" aria-hidden="true"></span>' + esc(X.pause) + '</button><button class="btn df-ov" type="button">' + esc(X.overview) + "</button></div></div>" +
        '<div class="df-body"><div class="df-main">' +
          '<div class="df-stage" role="img" aria-label="' + esc(X.describe) + '"><div class="df-still">' + dfSvg(L, X, steps) + '</div><div class="df-3d"></div>' + pins + chip + meter +
            '<div class="df-tip" aria-hidden="true" hidden><b></b><span></span></div></div>' +
          follow + flow + '<p class="df-cap" aria-hidden="true"><span class="df-cn"></span><span class="df-ct"></span></p></div>' +
          '<aside class="df-res" aria-labelledby="df-rh"><div class="df-rt"><p class="k" id="df-rh">' + esc(R.heading) + '</p><span class="k df-cnt"></span></div>' +
            '<div class="df-file"><span class="df-fi" aria-hidden="true"></span><div><b class="df-ft"></b><small class="df-fs"></small></div><span class="bb" aria-hidden="true"></span></div>' +
            row("good") + row("bad") +
            '<div class="df-foot"><a class="df-link" href="#">' + esc(R.link) + ARROW + '</a><div class="df-nav"><button class="btn df-prev" type="button" aria-label="' + esc(R.prev) + '">' + icon('<path d="M19 12H5M11 6l-6 6 6 6"/>') +
            '</button><button class="btn df-next" type="button" aria-label="' + esc(R.next) + '">' + icon(IC.arrow) + "</button></div></div></aside></div>" +
        '<p class="sr df-live" aria-live="polite"></p>' +
      '</div><p class="note">' + esc(X.note) + "</p>");
  }
  function factory(L) {
    var X = C.factory, el = $("#df"), top = $(".df-top");
    if (!el) { return; }
    var box = $(".df-3d", el), tip = $(".df-tip", el), live = $(".df-live", el), pauseB = $(".df-pause", el), pinEls = $$(".df-pin", el), blockEls = $$(".df-blocks i", el);
    var stB = $$(".df-st", el), mB = $$(".df-m", top), mode = "good", cur = 0, ctl = null, dead = false, sel = -1, act = -1, started = false, fixing = false, nBuilt = 0;
    var chipEl = $(".df-chip", el), trk = null, STN = [0, 1, 1, 2, 3, 4], FIXS = { cls: "f", ic: DF_FIX, txt: X.fixing || "" };
    function stText(i) { var s = X.stations[i]; return i === 1 && mode === "bad" && s.bad ? s.bad : s.text; }
    function caption() {
      var i = act >= 0 ? act : sel;
      $(".df-cn", el).textContent = i >= 0 ? pad2(i + 1) + " · " + X.stations[i].name : "";
      $(".df-ct", el).textContent = i >= 0 ? stText(i) : (ctl ? X.hint : "");
    }
    function show(i) {
      var c = L[i];
      if (!c) { return; }
      cur = i;
      $(".df-fi", el).innerHTML = icon(IC[DF_ICON[c.art] || "image"]);
      $(".df-ft", el).textContent = c.title;
      $(".df-fs", el).textContent = X.results.file + ": " + c.label;
      $(".df-cnt", el).textContent = (i + 1) + " / " + L.length;
      $(".df-good-l", el).textContent = c.good; $(".df-good-a", el).textContent = c.right;
      $(".df-bad-l", el).textContent = c.bad; $(".df-bad-a", el).textContent = c.wrong;
      $(".df-link", el).setAttribute("href", c.href);
    }
    /* the signs. The steps under the scene track the file the scene follows, like parcel tracking: done steps show their outcome,
       the current one what is being done with a bar that fills, the ones to come stay grey. Without the scene every step shows its
       outcome. The pins show which stations are working; the station of the followed file says what it does. */
    function outcome(n) {
      if (n === 0) { return { cls: "n", ic: "", txt: (X.stations[0].status || {})[mode] || "" }; }
      return { cls: mode === "good" ? "r" : "w", ic: mode === "good" ? IC.check : IC.close, txt: (X.stations[n].status || {})[mode] || "" };
    }
    function verb(stop) { return (X.doing || [])[Math.max(0, Math.min(5, stop))] || ""; }
    function stateOf(n) {
      if (!trk || dead) { return "all"; }
      var st = trk.stop < 0 ? 0 : trk.stop > 5 ? 5 : STN[trk.stop];
      return trk.stop > 5 || n < st ? "done" : n === st ? "cur" : "todo";
    }
    function stepSign(n) {
      var st = stateOf(n);
      if (st === "all") { return outcome(n); }
      if (st === "done") { return n === 1 && trk.fix === 2 ? FIXS : outcome(n); }
      if (st === "cur") { return n === 1 && trk.fix === 1 ? FIXS : { cls: "d", ic: "", txt: verb(trk.stop) + "…" }; }
      return { cls: "t", ic: "", txt: "" };
    }
    function paintSign(e, base, g) { e.className = base + " df-sg--" + g.cls; e.innerHTML = g.ic ? icon(g.ic) : g.cls === "d" ? "<b></b><b></b><b></b>" : g.cls === "n" ? "<b></b>" : ""; }
    function signs() {
      stB.forEach(function (b, n) {
        var st = stateOf(n), g = stepSign(n);
        paintSign($(".df-sg", b), "df-sg", g);
        $(".df-sst", b).textContent = g.txt;
        b.classList.toggle("is-done", st === "done"); b.classList.toggle("is-cur", st === "cur"); b.classList.toggle("is-todo", st === "todo");
        b.classList.toggle("is-work", st === "cur" && trk.work);
        if (st === "cur") { b.setAttribute("aria-current", "step"); } else { b.removeAttribute("aria-current"); }
        b.parentNode.classList.toggle("is-lead", stateOf(n + 1) === "cur");
      });
      pinEls.forEach(function (pe, n) {
        var live3d = !!trk && !dead, busy = live3d && trk.busy[n], spot = live3d && stateOf(n) === "cur";
        paintSign($(".df-ps", pe), "df-ps", n === 1 && fixing && mode === "good" ? FIXS : outcome(n));
        pe.classList.toggle("is-busy", busy); pe.classList.toggle("is-spot", spot);
        $(".df-pv", pe).textContent = spot && busy ? verb(trk.stop) + "…" : "";
      });
    }
    /* the scene moved on: the followed file, its stop, its tag and which stations are working */
    function track(t) {
      trk = t; fixing = !!t.fixing;
      el.style.setProperty("--dur", t.dur + "s");
      signs();
      var c = L[t.card];
      if (!c) { return; }
      var ic = icon(IC[DF_ICON[c.art] || "image"]);
      $(".df-fw", el).innerHTML = ic; $(".df-fn", el).textContent = c.label;
      $(".df-ci", chipEl).innerHTML = ic; $(".df-cf", chipEl).textContent = c.label;
      var g = t.tag === "none" ? { cls: "q", ic: "", txt: (X.scene || {}).noLabel || "" } :
        { cls: t.mark === "check" ? "r" : t.mark === "cross" ? "w" : t.mark === "fix" ? "f" : "l", ic: t.mark === "check" ? IC.check : t.mark === "cross" ? IC.close : t.mark === "fix" ? DF_FIX : DF_ST_IC[1], txt: t.tag === "good" ? c.good : c.bad };
      var sg = $(".df-sg", chipEl);
      paintSign(sg, "df-sg", g);
      if (g.cls === "q") { sg.textContent = "?"; }
      $(".df-ctt", chipEl).textContent = g.txt;
      chipEl.setAttribute("data-t", g.cls);
      chipEl.classList.toggle("is-done", t.stop > 5);
    }
    /* The chip hangs under the followed file, so the machine working above it stays in view.
       It slides sideways, or moves over the file, to keep clear of the build meter and the edges. */
    function place(spot) {
      var W = box.clientWidth, H = box.clientHeight, cw = chipEl.offsetWidth, ch = chipEl.offsetHeight,
        m = $(".df-meter", el), x = spot.x, up = false, L, T, tx;
      function fit(below) {
        var lo = 6, hi = W - 6 - cw;
        T = below ? spot.y + 9 : spot.ty - 9 - ch;
        if (m && T + ch > m.offsetTop - 6 && T < m.offsetTop + m.offsetHeight + 6) { hi = Math.min(hi, m.offsetLeft - 8 - cw); }
        L = Math.max(lo, Math.min(hi, x - cw / 2));
        tx = x - L;
        return tx >= 14 && tx <= cw - 14 && T + ch <= H - 4;
      }
      if (!fit(true)) { up = fit(false); if (!up) { fit(true); } }
      tx = Math.max(14, Math.min(cw - 14, tx));
      chipEl.style.transform = "translate3d(" + L.toFixed(1) + "px," + T.toFixed(1) + "px,0)";
      chipEl.style.setProperty("--tx", tx.toFixed(0) + "px");
      chipEl.classList.toggle("is-up", up);
      chipEl.classList.toggle("is-off", !spot.on);
    }
    function meter(n) {
      nBuilt = n;
      blockEls.forEach(function (b, k) { b.classList.toggle("is-on", k < n); });
      $(".df-mtx", el).textContent = fill((X.meter || {}).text, { n: n, total: L.length });
    }
    function setMode(m, by) {
      mode = m === "bad" ? "bad" : "good";
      el.setAttribute("data-mode", mode);
      root.setAttribute("data-dq", mode); /* the hero, the ID card band and the factory share the colour of the data */
      lyTint(mode);
      mB.forEach(function (b) { b.setAttribute("aria-pressed", b.getAttribute("data-m") === mode ? "true" : "false"); });
      $$(".df-li", top.parentNode).forEach(function (e) { e.innerHTML = icon(mode === "good" ? IC.check : IC.close); });
      $(".df-lt", top).textContent = X.lines[mode];
      $(".df-nt", el).textContent = X.modes[mode];
      $("#df-sx1").textContent = stText(1);
      $(".df-row--good", el).classList.toggle("is-now", mode === "good");
      $(".df-row--bad", el).classList.toggle("is-now", mode === "bad");
      if (mode === "bad") { fixing = false; }
      signs();
      caption();
      if (by === "user") {
        top.classList.add("is-tried");
        if (ctl) { ctl.setMode(mode, true); }
        var c = L[cur];
        live.textContent = fill(X.announce, { mode: X.modes[mode], line: X.lines[mode], file: c.label, answer: mode === "good" ? c.right : c.wrong });
      }
    }
    function select(i) {
      sel = i;
      stB.forEach(function (b, n) { b.setAttribute("aria-pressed", n === i ? "true" : "false"); });
      pinEls.forEach(function (pe, n) { pe.classList.toggle("is-sel", n === i); });
      el.setAttribute("data-sel", i >= 0 ? String(i) : "");
      caption();
    }
    function pick(n) {
      if (sel === n) { select(-1); if (ctl) { ctl.overview(); } return; }
      select(n);
      if (ctl) { ctl.focus(n); }
    }
    function on(n) { act = n; if (ctl) { ctl.mark(n); } caption(); }
    function out(n) { if (act === n) { act = -1; if (ctl) { ctl.mark(-1); } caption(); } }
    /* the still version: the switch, the steps and the results panel still work, with buttons to step through the files */
    function still() {
      if (dead) { return; }
      dead = true;
      if (ctl) { var c = ctl; ctl = null; try { c.destroy(); } catch (e) {} }
      el.classList.remove("is-3d", "is-run");
      el.classList.add("is-still");
      tip.hidden = true;
      trk = null;
      signs();
      meter(L.length);
      caption();
    }
    mB.forEach(function (b) { b.addEventListener("click", function () { setMode(b.getAttribute("data-m"), "user"); }); });
    stB.forEach(function (b, n) {
      b.addEventListener("click", function () { pick(n); });
      b.addEventListener("mouseenter", function () { on(n); }); b.addEventListener("focus", function () { on(n); });
      b.addEventListener("mouseleave", function () { out(n); }); b.addEventListener("blur", function () { out(n); });
    });
    pinEls.forEach(function (pe, n) {
      pe.addEventListener("click", function () { pick(n); });
      pe.addEventListener("mouseenter", function () { on(n); });
      pe.addEventListener("mouseleave", function () { out(n); });
    });
    $(".df-ov", el).addEventListener("click", function () { select(-1); if (ctl) { ctl.overview(); } });
    pauseB.addEventListener("click", function () {
      var paused = pauseB.getAttribute("aria-pressed") !== "true";
      pauseB.setAttribute("aria-pressed", paused ? "true" : "false");
      el.classList.toggle("is-paused", paused);
      if (ctl) { if (paused) { ctl.pause(); } else { ctl.play(); } }
    });
    $(".df-prev", el).addEventListener("click", function () { show((cur - 1 + L.length) % L.length); });
    $(".df-next", el).addEventListener("click", function () { show((cur + 1) % L.length); });
    show(0);
    setMode("good");
    meter(0);
    if (!lanyardOK()) { still(); return; }

    function start() {
      if (started) { return; }
      started = true;
      var F = siteFonts();
      Promise.all([window.SanjidLanyard ? 0 : need("js/lanyard.js")]).then(function () {
        return window.SanjidFactory ? 0 : need("js/factory.js");
      }).then(function () {
        if (!window.SanjidFactory || !window.SanjidLanyard || !window.SanjidLanyard.THREE) { throw new Error("factory files missing"); }
        return fontsReady(["400 64px " + F.serif, "500 24px " + F.sans, "500 20px " + F.mono, "600 20px " + F.mono, "700 20px " + F.mono]);
      }).then(function () {
        if (dead) { return; }
        var cs = window.getComputedStyle(root), v = function (n) { return cs.getPropertyValue(n).trim(); }, nProj = 0;
        cats.forEach(function (f) { nProj += f.items.length; });
        var S = X.scene || {};
        ctl = window.SanjidFactory.mount(box, {
          cards: L,
          steps: (C.process && C.process.steps || []).length || 5,
          plate: ((C.hero && C.hero.facts) || []).map(function (f) { return { value: f.value === "projects" ? String(nProj) : String(f.value), label: f.label }; }),
          text: { stations: X.stations.map(function (s) { return s.name; }), modes: X.modes, badge: S.badge || {}, zone: S.zone, plateTitle: S.plateTitle, noLabel: S.noLabel, labelWord: S.labelWord,
            sentBack: S.sentBack, notChecked: S.notChecked, types: S.types || [], curve: S.curve, model: S.model, newExample: S.newExample, guess: S.guess, key: S.key,
            rawFile: S.rawFile, answer: S.answer, art: S.art || {} },
          colors: { good: v("--ac"), good2: v("--ac2"), bad: v("--l4"), fix: v("--l2"), fa: v("--fa"), mu: v("--mu"), goodInk: "#0a6e47", badInk: "#c42d47" },
          fonts: F,
          mode: mode,
          auto: !top.classList.contains("is-tried")
        }, {
          onReady: function () { if (!dead) { el.classList.add("is-3d"); caption(); } },
          onError: still,
          onCard: function (i) { show(i); },
          onMode: function (m) { setMode(m, "auto"); },
          onStation: function (i) { select(i); },
          onTrack: track,
          onBuilt: function (n) { meter(n); },
          onPins: function (list, spot) {
            if (!el.classList.contains("is-run")) { el.classList.add("is-run"); }
            list.forEach(function (q, n) {
              var pe = pinEls[n];
              if (!pe) { return; }
              pe.style.transform = "translate3d(" + q.x.toFixed(1) + "px," + q.y.toFixed(1) + "px,0)";
              pe.classList.toggle("is-off", !q.on);
            });
            if (spot) { place(spot); }
          },
          onHover: function (i, x, y) {
            pinEls.forEach(function (pe, n) { pe.classList.toggle("is-hot", n === i); });
            if (i < 0) { tip.hidden = true; return; }
            $("b", tip).textContent = pad2(i + 1) + " · " + X.stations[i].name;
            $("span", tip).textContent = stText(i);
            var w = box.clientWidth;
            tip.style.left = Math.max(130, Math.min(w - 130, x)) + "px";
            tip.style.top = Math.max(90, y) + "px";
            tip.hidden = false;
          }
        });
        if (!ctl) { still(); }
      }).catch(still);
    }
    var near = new IntersectionObserver(function (en) {
      if (en[0].isIntersecting) { near.disconnect(); start(); }
    }, { rootMargin: "600px 0px" });
    near.observe(el);
  }

  if (page === "home") {
    put("hero", heroH());
    heroCanvas();
    lanyard();
    /* the AI data factory sits right under the ID card and the bio; its switch recolours the hero */
    var dfL = C.factory ? factoryCards() : [];
    if (dfL.length) {
      put("factory", factoryH(dfL), "sec");
      factory(dfL);
    }
    put("worked", clientsH());
    clients();

    var allP = [];
    cats.forEach(function (f) { f.items.forEach(function (x) { allP.push({ f: f, x: x }); }); });
    put("impact", wrap(secHead(C.impact.eyebrow, C.impact.heading) + '<ul class="stats reveal">' + C.impact.items.map(function (s, n) {
      return '<li class="stat"><span class="k">' + pad2(n + 1) + '</span><b class="stat-v" data-v="' + esc(s.value) + '">' + esc(s.value) + "</b>" +
        '<span class="stat-bar" aria-hidden="true">' + (s.pct ? '<i style="--p:' + Number(s.pct) + '%"></i>' : "") + '</span><span class="stat-l">' + esc(s.label) + "</span></li>";
    }).join("") + "</ul>"), "sec");

    var scStart = 0;
    allP.forEach(function (e, i) { if (e.x.id === "dashcam") { scStart = i; } });
    if (allP.length) {
      put("work", wrap(secHead(C.work.eyebrow, C.work.heading, C.work.intro) + '<div class="reveal">' + showcaseH(allP, scStart) + "</div>" +
        (C.work.wall && C.work.wall.home ? '<div class="sc-more"><a class="btn" href="work.html">' + esc(C.work.wall.home) + ARROW + "</a></div>" : "") +
        '<p class="note">' + esc(C.work.note) + "</p>"), "sec");
      showcase(allP, scStart);
    }

    var A = C.about;
    /* About is text only: the photo is on the ID card in the hero */
    put("about", wrap(secHead(A.eyebrow, A.heading) + '<div class="about about--solo"><div class="about-txt reveal"><p class="lead">' + esc(A.lead) + "</p>" +
      A.paragraphs.map(function (t) { return "<p>" + esc(t) + "</p>"; }).join("") +
      (A.facts ? '<dl class="facts">' + A.facts.map(function (f) { return '<div><dt class="k">' + esc(f.k) + "</dt><dd>" + esc(f.v) + "</dd></div>"; }).join("") + "</dl>" : "") +
      '<span class="k">' + esc(A.topLabel) + "</span>" + tagsH(A.top, "tags--lg") + "</div></div>"), "sec");
  }

  if (page === "home") {
    var F = C.focus, P = C.process, E = C.explore, T = C.tools, K = C.contact;
    /* bento grid; the large card's outline icon (.fi-bg) is decoration only */
    put("focus", wrap(secHead(F.eyebrow, F.heading) + '<div class="bento"><ul class="focus">' + F.items.map(function (i) {
      var ic = icon(IC[i.icon] || IC.qa);
      return '<li class="reveal"><span class="fi">' + ic + '</span><span class="fi-bg" aria-hidden="true">' + ic + "</span><h3>" + esc(i.title) + "</h3><p>" + esc(i.text) + "</p></li>";
    }).join("") + '</ul><span class="bento-fx" aria-hidden="true"></span></div>'), "sec");
    bento();
    put("process", wrap(secHead(P.eyebrow, P.heading) + '<ol class="steps reveal">' + P.steps.map(function (s, n) {
      return '<li class="step"><span class="k">' + pad2(n + 1) + "</span><h3>" + esc(s.title) + "</h3><p>" + esc(s.text) + "</p></li>";
    }).join("") + "</ol>"), "sec");
    put("path", wrap(secHead(E.eyebrow, E.heading, E.intro) + '<ul class="index">' + E.items.map(function (e) {
      return '<li class="reveal"><a class="ix" href="' + esc(e.href) + '"><span class="ix-n k">' + esc(e.n) + '</span><div class="ix-b"><h3>' + esc(e.title) + '</h3><p class="ix-d">' + esc(e.text) + '</p><span class="ix-a" aria-hidden="true">' + icon(IC.arrow) + "</span></div></a></li>";
    }).join("") + "</ul>"), "sec");
    put("tools", wrap(secHead(T.eyebrow, T.heading) + '<div class="tools">' + T.groups.map(function (g) {
      return '<div class="tg reveal"><h3 class="k">' + esc(g.name) + "</h3><ul>" + g.list.map(function (t) { return "<li>" + fmtItem(t) + "</li>"; }).join("") + "</ul></div>";
    }).join("") + "</div>"), "sec");

    var btns = [];
    if (K.email) { btns.push('<a class="btn btn--pri" href="mailto:' + esc(K.email) + '">Email me' + ARROW + "</a>"); }
    if (K.linkedin) { btns.push('<a class="btn" href="' + esc(K.linkedin) + '" target="_blank" rel="noopener noreferrer">LinkedIn' + NE + "</a>"); }
    if (K.github) { btns.push('<a class="btn" href="' + esc(K.github) + '" target="_blank" rel="noopener noreferrer">GitHub' + NE + "</a>"); }
    var gmt = /GMT\s*([+-]\d{1,2})(?::?(\d{2}))?/.exec(K.note || "");
    put("contact", wrap('<div class="contact reveal"><div>' + kicker(K.eyebrow || "Contact", K.heading) + "<h2>" + accent(K.heading) + '</h2><p class="sub">' + esc(K.intro) + "</p>" +
      (K.email ? '<button class="mail" type="button" data-mail="' + esc(K.email) + '" aria-label="Copy email address ' + esc(K.email) + '"><span class="mail-a">' + esc(K.email) + '</span><span class="mail-b">Copy</span></button><span class="sr" id="copied" aria-live="polite"></span>' : "") +
      '<div class="ct-btns">' + btns.join("") + "</div>" +
      (K.note ? '<p class="ct-note"><span class="k">' + esc(K.note) + "</span>" + (gmt ? '<span class="k" id="lt"></span>' : "") + "</p>" : "") +
      "</div></div>"), "sec");
    if (gmt) {
      var off = (parseInt(gmt[1], 10) + (gmt[2] ? (gmt[1].charAt(0) === "-" ? -1 : 1) * parseInt(gmt[2], 10) / 60 : 0)) * 36e5;
      var lt = $("#lt"), tick = function () { var d = new Date(Date.now() + off); lt.innerHTML = "Local time <b>" + pad2(d.getUTCHours()) + ":" + pad2(d.getUTCMinutes()) + "</b>"; };
      tick(); setInterval(tick, 15000);
    }
    var mc = $(".mail");
    if (mc) {
      mc.addEventListener("click", function () {
        var t = mc.getAttribute("data-mail"), act = $(".mail-b", mc), live = $("#copied");
        function done() { act.textContent = "Copied"; mc.classList.add("ok"); if (live) { live.textContent = "Email address copied"; } setTimeout(function () { act.textContent = "Copy"; mc.classList.remove("ok"); }, 1800); }
        function fallback() { var ta = doc.createElement("textarea"); ta.value = t; ta.setAttribute("readonly", ""); ta.style.cssText = "position:fixed;opacity:0"; doc.body.appendChild(ta); ta.select(); try { doc.execCommand("copy"); done(); } catch (e) {} doc.body.removeChild(ta); }
        if (navigator.clipboard && navigator.clipboard.writeText) { navigator.clipboard.writeText(t).then(done, fallback); } else { fallback(); }
      });
    }
  }

  /* ---------- inner pages ---------- */
  function pHead(k, t, sub, extra) {
    return '<header class="phead"><p class="k">' + esc(k) + '</p><h1 class="ptitle">' + accent(t) + "</h1>" + (sub ? '<p class="plead">' + esc(sub) + "</p>" : "") + (extra || "") + "</header>";
  }
  function filtersH(list, label) {
    return '<div class="filters" role="group" aria-label="' + esc(label) + '">' + list.map(function (f, n) {
      return '<button class="fbtn" type="button" data-g="' + esc(f.id) + '" aria-pressed="' + (n === 0) + '">' + esc(f.label) + "</button>";
    }).join("") + "</div>";
  }
  function bindFilters(draw) {
    var bs = $$(".fbtn[data-g]");
    bs.forEach(function (b) {
      b.addEventListener("click", function () {
        bs.forEach(function (o) { o.setAttribute("aria-pressed", o === b); });
        draw(b.getAttribute("data-g"));
      });
    });
  }
  function swapIn(el) { el.classList.remove("swap"); void el.offsetWidth; el.classList.add("swap"); }

  /* ---------- work page: the wall ----------
     work.html and field links (work.html#annotation) open on a wall of the field's projects; project links (#field/id) skip it.
     Grey data points drift over faint, tilted project cards. Scrolling lines the points up into an even grid, straightens the wall and
     slides its three rows apart; a card opens a quick look (a <dialog>). Everything comes from the field's projects: three cards per
     project (its full drawing and its first two close-ups), its label as caption, its closeups names as tags on the points.
     Rebuilt from the motion values of the original effects (no source copied). One requestAnimationFrame loop runs the points, the
     wall and the springs; it stops when nothing moves, off screen and in hidden tabs. Reduced motion: a simple grid, points lined up. */
  var WL = C.work.wall;
  function hasWall(f) { return !!(WL && f && f.items.length >= 4); }
  function navH() { return parseFloat(window.getComputedStyle(root).getPropertyValue("--nav-h")) || 68; }
  /* instant scroll, also where the page otherwise scrolls smoothly */
  function jump(y) { var b = root.style.scrollBehavior; root.style.scrollBehavior = "auto"; window.scrollTo(0, Math.max(0, Math.round(y))); root.style.scrollBehavior = b; }
  function wallKit() {
    var still = reduce, on = false, list = [], info = [], el = null, pin = null, tilt = null, rows = [], head = null, cv = null, ctx = null, io = null;
    var L = { W: 0, h: 0, sec: 1, top: 0, nav: 68, end: 0.4, cw: 300, gap: 20, S: 0, tf: 1, reps: 0, x0: 0, cardH: 0, wallH: 0, yTop: 0, yBot: 0, y0: 0 };
    var sp = { x: 0, v: 0 }, sf = { x: 0, v: 0 }, sox = { x: 0, v: 0 }, soy = { x: 0, v: 0 }, fT = 0, fCard = null, al = 0, css = [];
    var raf = 0, last = 0, seen = true, dirty = true, wyT = 0, rzF = 0;
    function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
    function lerp(a, b, t) { return a + (b - a) * t; }
    /* damped spring (mass 1), stepped in small slices so it stays stable at any frame rate; false once it has settled */
    function spring(s, to, k, c, dt, eps) {
      var n = Math.max(1, Math.ceil(dt * 240)), h = dt / n, i;
      for (i = 0; i < n; i++) { s.v += (-k * (s.x - to) - c * s.v) * h; s.x += s.v * h; }
      if (Math.abs(s.x - to) < eps && Math.abs(s.v) < eps * 10) { s.x = to; s.v = 0; return false; }
      return true;
    }
    function quiet(svg) { return svg.replace(/ role="img" aria-label="[^"]*"/, ' aria-hidden="true" focusable="false"'); }
    function fit(svg) { return svg.replace("<svg ", '<svg preserveAspectRatio="xMidYMid slice" '); }

    /* cards: kind 0 is the full drawing, 1 and 2 the first two close-ups. One card per project is a real button; repeats are hidden */
    function cardH(i, kind, real) {
      var x = list[i].x, sh = info[i].shots[kind - 1];
      var inner = '<span class="wl-viz">' + (kind ? fit(cropSvg(x, sh.crop)) : quiet(vis(x, false))) + '</span><span class="wl-cap">' + icon(DTI[x.visual] || IC.qa) + "<span>" + esc(info[i].label) + "</span></span>" + BB;
      return real ? '<button class="wl-card" type="button" data-i="' + i + '" aria-label="' + esc(fill(WL.card, { title: x.title })) + '">' + inner + "</button>" :
        '<div class="wl-card" data-i="' + i + '" aria-hidden="true">' + inner + "</div>";
    }
    /* each row shows every project once; the rows start at different projects so none sits above itself, and mix the card kinds */
    function rowSet(r, real) {
      var n = list.length, off = [0, Math.ceil(n / 3), Math.ceil(2 * n / 3)][r], o = "", k, j;
      for (k = 0; k < n; k++) { j = (k + off) % n; o += cardH(j, (j + r) % 3, real); }
      return o;
    }
    function html(f, backs) {
      list = f.items.map(function (x) { return { f: f, x: x }; });
      info = list.map(scInfo);
      var h = '<div class="wl-head"><div class="wrap">' + backs + pHead("See my work", f.label, f.tagline) +
        '<div class="wl-more"><p class="wl-hint">' + esc(WL.hint) + '</p><a class="wl-skip" href="#wk">' + esc(WL.skip) + ' <span aria-hidden="true">↓</span></a></div></div></div>';
      if (still) {
        return '<div class="wl is-still" id="wall"><canvas class="wl-cv" aria-hidden="true"></canvas>' + h + '<div class="wrap wl-gw"><div class="wl-grid">' +
          list.map(function (e, i) { return cardH(i, 0, true); }).join("") + "</div></div></div>";
      }
      return '<div class="wl" id="wall">' + h + '<div class="wl-pin"><canvas class="wl-cv" aria-hidden="true"></canvas><div class="wl-stage"><div class="wl-tilt">' +
        '<div class="wl-row"></div><div class="wl-row"></div><div class="wl-row"></div></div></div></div></div>';
    }

    /* layout: card size, slide distance, how often each row repeats so it reaches past both edges at every tilt and slide */
    function progress() { return clamp((window.pageYOffset + L.nav - L.top) / L.sec, 0, 1); }
    function layout() {
      if (!on || !el) { return; }
      var vw = root.clientWidth, phone = vw < 768, m = 16, room, setW, need, reps, r, k, o;
      L.W = vw;
      L.nav = navH();
      if (!still) {
        L.gap = parseFloat(window.getComputedStyle(el).getPropertyValue("--gap")) || 20;
        L.cw = Math.round(clamp(vw * 0.28, 230, 384));
        el.style.setProperty("--cw", L.cw + "px");
        L.tf = phone ? 0.5 : 1;
        L.S = Math.min(1000, vw * 0.6) * L.tf;
        L.h = pin.offsetHeight;
        L.sec = Math.max(1, el.offsetHeight);
        L.end = clamp((L.sec - L.h) / L.sec, 0.26, 1);
        L.top = el.getBoundingClientRect().top + window.pageYOffset;
        setW = list.length * (L.cw + L.gap);
        need = 1.25 * Math.max(vw + 2 * L.S, 1.07 * vw + 0.37 * L.h * L.tf) + 2 * L.cw;
        reps = Math.max(1, Math.ceil(need / setW));
        if (reps !== L.reps) {
          L.reps = reps;
          for (r = 0; r < 3; r++) {
            o = rowSet(r, r === 0);
            for (k = 1; k < reps; k++) { o += rowSet(r, false); }
            rows[r].innerHTML = o;
          }
        }
        L.x0 = (vw - (reps * setW - L.gap)) / 2;
        L.cardH = rows[0].firstChild.offsetHeight;
        L.wallH = tilt.offsetHeight;
        room = L.h - L.wallH;
        /* a wall taller than the screen (short laptops) moves from its top row to its bottom row while it is pinned */
        if (room >= 0) { L.yTop = L.yBot = room / 2; } else { L.yTop = m; L.yBot = room - m; }
        L.y0 = L.yTop - 0.1 * L.h;
        css = [];
      }
      if (ctx) { size(cv.clientWidth, cv.clientHeight, phone); }
      dirty = true;
    }

    /* the wall: one spring on the scroll progress (stiffness 300, damping 30) drives the tilt, the rows, the header and the points */
    function wallTick(dt) {
      var mv = spring(sp, progress(), 300, 30, dt, 1e-4), p = sp.x, q = clamp(p / 0.25, 0, 1), oxT = 0, oyT = 0, ty, fs, st, bx, cl, m, hp, s, r;
      ty = p < 0.25 ? lerp(L.y0, L.yTop, q) : lerp(L.yTop, L.yBot, clamp((p - 0.25) / Math.max(0.01, L.end - 0.25), 0, 1));
      /* a card with keyboard focus: its row slides and the wall moves until the whole card is on screen */
      if (fCard && fCard.isConnected) {
        m = Math.max(16, L.W * 0.04);
        bx = L.x0 + L.S * p;
        cl = bx + fCard.offsetLeft;
        if (cl < m) { oxT = m - cl; } else if (cl + L.cw > L.W - m) { oxT = L.W - m - L.cw - cl; }
        if (ty < 16) { oyT = 16 - ty; } else if (ty + L.cardH > L.h - 16) { oyT = L.h - 16 - L.cardH - ty; }
      }
      mv = spring(sf, fT, 300, 30, dt, 1e-3) || mv;
      mv = spring(sox, oxT, 300, 30, dt, 0.05) || mv;
      mv = spring(soy, oyT, 300, 30, dt, 0.05) || mv;
      fs = clamp(sf.x, 0, 1);
      st = Math.max(q, fs);
      al = Math.max(q * q * (3 - 2 * q), fs);
      set(0, tilt, "transform", "translate3d(0," + (ty + soy.x).toFixed(1) + "px,0) rotateX(" + (15 * L.tf * (1 - st)).toFixed(2) + "deg) rotateZ(" + (20 * L.tf * (1 - st)).toFixed(2) + "deg)");
      set(1, tilt, "opacity", (0.2 + 0.8 * st).toFixed(3));
      for (r = 0; r < 3; r++) {
        s = L.x0 + (r === 1 ? -1 : 1) * L.S * p + (r === 0 ? sox.x : 0);
        set(2 + r, rows[r], "transform", "translate3d(" + s.toFixed(1) + "px,0,0)");
      }
      /* the header fades before the cards reach half brightness (they do at p = .125) */
      hp = Math.min(1 - clamp(p / 0.1, 0, 1), 1 - fs);
      set(5, head, "opacity", hp.toFixed(3));
      set(6, head, "transform", hp > 0.999 ? "none" : "translate3d(0," + (-20 * (1 - hp)).toFixed(1) + "px,0)");
      if ((hp < 0.05) !== head.classList.contains("is-gone")) { head.classList.toggle("is-gone", hp < 0.05); }
      return mv;
    }
    function set(k, node, prop, v) { if (css[k] !== v) { css[k] = v; node.style[prop] = v; } }

    /* ---- the data points ---- */
    var P = [], PW = 0, PH = 0, dpr = 1, ord = [], placed = false, col = null, spr = {}, cur = null, lastMove = -1e9, autoI = -1, autoT = 0, pool = [];
    function rgba(c, a) { return "rgba(" + c[0] + "," + c[1] + "," + c[2] + "," + a + ")"; }
    /* colours and font come from the CSS variables */
    function colors() {
      var cs = window.getComputedStyle(el), t = doc.createElement("canvas").getContext("2d");
      function rgb(v) {
        t.fillStyle = "#888";
        t.fillStyle = (v || "").trim() || "#888";
        var c = t.fillStyle, m = /^#(..)(..)(..)$/.exec(c);
        return m ? [parseInt(m[1], 16), parseInt(m[2], 16), parseInt(m[3], 16)] : (c.match(/[\d.]+/g) || [136, 136, 136]).slice(0, 3).map(Number);
      }
      col = { mu: rgb(cs.getPropertyValue("--mu")), ac: rgb(cs.getPropertyValue("--ac")), ink: rgb(cs.getPropertyValue("--ac-ink")), mono: cs.getPropertyValue("--mono").trim() || "monospace" };
      spr.mu = sprite(col.mu);
      spr.ac = sprite(col.ac);
    }
    /* soft halo, drawn once and reused for every point */
    function sprite(c) {
      var s = doc.createElement("canvas"), x, g;
      s.width = s.height = 64;
      x = s.getContext("2d");
      g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
      g.addColorStop(0, rgba(c, 0.5));
      g.addColorStop(0.3, rgba(c, 0.15));
      g.addColorStop(1, rgba(c, 0));
      x.fillStyle = g;
      x.fillRect(0, 0, 64, 64);
      return s;
    }
    function seed(n) {
      var a, s, ch = P.length !== n;
      while (P.length < n) {
        a = Math.random() * 6.2832;
        s = 3 + Math.random() * 6; /* drift of 3 to 9 px a second */
        P.push({ x: Math.random() * PW, y: Math.random() * PH, vx: Math.cos(a) * s, vy: Math.sin(a) * s, ph: Math.random() * 6.2832, r: 1.1 + Math.random() * 0.9, ox: 0, oy: 0, gx: 0, gy: 0, X: 0, Y: 0, R: 1, lab: 0, tag: "" });
      }
      if (P.length > n) { P.length = n; }
      if (ch) { placed = false; }
      P.forEach(function (p, i) { p.tag = pool.length ? pool[i % pool.length] : ""; });
    }
    /* canvas size. Only the height changed (a phone's address bar): the points stay. The width changed: they keep their place in proportion */
    function size(w, h, phone) {
      var d = Math.min(window.devicePixelRatio || 1, phone ? 1.5 : 2), i;
      if (!w || !h) { return; }
      if (PW && w !== PW) { for (i = 0; i < P.length; i++) { P[i].x *= w / PW; P[i].y *= h / PH; } }
      PW = w;
      PH = h;
      dpr = d;
      if (cv.width !== Math.round(w * d) || cv.height !== Math.round(h * d)) { cv.width = Math.round(w * d); cv.height = Math.round(h * d); }
      ctx.setTransform(d, 0, 0, d, 0, 0);
      seed(phone ? 40 : 85);
      if (still || placed) { assign(); }
    }
    /* the even grid: slots in rows, each point takes the slot nearest its place in the reading order (rows by height, then left to right) */
    function cols() { return Math.max(2, Math.round(Math.sqrt(P.length * PW / PH))); }
    function assign() {
      var n = P.length, c = cols(), idx = P.map(function (p, i) { return i; }), r;
      idx.sort(function (a, b) { return P[a].y + P[a].oy - P[b].y - P[b].oy; });
      ord = [];
      for (r = 0; r * c < n; r++) { ord = ord.concat(idx.slice(r * c, r * c + c).sort(function (a, b) { return P[a].x + P[a].ox - P[b].x - P[b].ox; })); }
      var rr = Math.ceil(n / c), sx = PW / c, sy = PH * 0.84 / rr;
      ord.forEach(function (pi, s) {
        var row = Math.floor(s / c), inRow = Math.min(c, n - row * c);
        P[pi].gx = (s % c + 0.5 + (c - inRow) / 2) * sx;
        P[pi].gy = PH * 0.08 + (row + 0.5) * sy;
      });
      placed = true;
    }
    function pick() {
      var i, k, p;
      for (k = 0; k < 10; k++) { i = Math.floor(Math.random() * P.length); p = P[i]; if (i !== autoI && p.X > 50 && p.X < PW - 50 && p.Y > 50 && p.Y < PH - 50) { return i; } }
      return Math.floor(Math.random() * P.length);
    }
    function ptsTick(dt, now) {
      var a = still ? 1 : al, fr = 1 - a, n = P.length, k = 1 - Math.exp(-dt * 5), kl = 1 - Math.exp(-dt * 9), mv = false, want = {}, i, p, dx, dy, d, tx, ty, best;
      if (!n || !col) { return false; }
      if (a > 0 && !placed) { assign(); }
      if (a <= 0 && placed && !still) { placed = false; }
      for (i = 0; i < n; i++) {
        p = P[i];
        if (fr > 0.001) {
          p.x += p.vx * dt * fr;
          p.y += p.vy * dt * fr;
          if (p.x < -20) { p.x += PW + 40; } else if (p.x > PW + 20) { p.x -= PW + 40; }
          if (p.y < -20) { p.y += PH + 40; } else if (p.y > PH + 20) { p.y -= PH + 40; }
          mv = true;
        }
        /* a gentle pull toward the cursor within 220 px */
        tx = ty = 0;
        if (cur && fr > 0.001) {
          dx = cur.x - p.x;
          dy = cur.y - p.y;
          d = Math.sqrt(dx * dx + dy * dy);
          if (d < 220) { tx = dx * 0.14 * (1 - d / 220) * fr; ty = dy * 0.14 * (1 - d / 220) * fr; }
        }
        if (Math.abs(tx - p.ox) + Math.abs(ty - p.oy) > 0.05) { p.ox += (tx - p.ox) * k; p.oy += (ty - p.oy) * k; mv = true; } else { p.ox = tx; p.oy = ty; }
        p.X = lerp(p.x + p.ox, p.gx, a);
        p.Y = lerp(p.y + p.oy, p.gy, a);
        p.R = p.r * (1 + (fr > 0.001 ? 0.25 * Math.sin(now / 1000 * 1.4 + p.ph) * fr : 0));
      }
      /* labels: the three points nearest a moving cursor; on touch, or when the cursor is still, one point at a time */
      if (cur && now - lastMove < 2500) {
        best = P.map(function (q, j) { return [(q.X - cur.x) * (q.X - cur.x) + (q.Y - cur.y) * (q.Y - cur.y), j]; }).sort(function (u, v) { return u[0] - v[0]; });
        for (i = 0; i < 3 && i < n; i++) { want[best[i][1]] = 1; }
        autoI = -1;
        mv = true;
      } else if (!still && a < 0.98) {
        if (now >= autoT || autoI < 0 || autoI >= n) { autoI = pick(); autoT = now + 3000; }
        want[autoI] = 1;
        mv = true;
      } else { autoI = -1; }
      for (i = 0; i < n; i++) {
        p = P[i];
        d = want[i] ? 1 : 0;
        if (still || Math.abs(d - p.lab) < 0.01) { p.lab = d; } else { p.lab += (d - p.lab) * kl; mv = true; }
      }
      if (mv || dirty) { draw(a); }
      dirty = false;
      return mv;
    }
    function rr(x, y, w, h, r) { ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); }
    function draw(a) {
      var n = P.length, R = 160, R2 = R * R, B = 5, paths = [[], [], [], [], []], labs = [], spots = [], i, j, p, q, dx, dy, d2, b, k, pa, hr, s, w, h, c, t;
      ctx.clearRect(0, 0, PW, PH);
      /* lines between points closer than 160 px, stronger when closer (batched by strength) */
      for (i = 0; i < n; i++) {
        p = P[i];
        if (p.lab > 0.01) { labs.push(p); }
        for (j = i + 1; j < n; j++) {
          q = P[j];
          dx = p.X - q.X;
          dy = p.Y - q.Y;
          d2 = dx * dx + dy * dy;
          if (d2 < R2) { b = Math.min(B - 1, Math.floor((1 - Math.sqrt(d2) / R) * B)); paths[b].push(p.X, p.Y, q.X, q.Y); }
        }
      }
      ctx.lineWidth = 1;
      ctx.strokeStyle = rgba(col.mu, 1);
      for (b = 0; b < B; b++) {
        pa = paths[b];
        if (!pa.length) { continue; }
        ctx.globalAlpha = (b + 1) / B * 0.22 * (1 - 0.35 * a);
        ctx.beginPath();
        for (k = 0; k < pa.length; k += 4) { ctx.moveTo(pa[k], pa[k + 1]); ctx.lineTo(pa[k + 2], pa[k + 3]); }
        ctx.stroke();
      }
      ctx.strokeStyle = rgba(col.ac, 1);
      labs.forEach(function (l) {
        P.forEach(function (o) {
          if (o === l) { return; }
          var ex = l.X - o.X, ey = l.Y - o.Y, dd = ex * ex + ey * ey;
          if (dd < R2) { ctx.globalAlpha = (1 - Math.sqrt(dd) / R) * 0.55 * l.lab; ctx.beginPath(); ctx.moveTo(l.X, l.Y); ctx.lineTo(o.X, o.Y); ctx.stroke(); }
        });
      });
      /* points: soft halo and a small core that pulses slowly */
      for (i = 0; i < n; i++) {
        p = P[i];
        hr = p.R * 7;
        ctx.globalAlpha = 0.6 * (1 - p.lab);
        ctx.drawImage(spr.mu, p.X - hr, p.Y - hr, hr * 2, hr * 2);
      }
      ctx.globalAlpha = 0.72;
      ctx.fillStyle = rgba(col.mu, 1);
      ctx.beginPath();
      for (i = 0; i < n; i++) { p = P[i]; ctx.moveTo(p.X + p.R, p.Y); ctx.arc(p.X, p.Y, p.R, 0, 6.2832); }
      ctx.fill();
      /* labeled points: mint, a corner-mark box and a tag (the project's close-up names) */
      labs.sort(function (u, v) { return v.lab - u.lab; });
      ctx.font = "600 10px " + col.mono;
      ctx.textBaseline = "middle";
      labs.forEach(function (l) {
        hr = l.R * 9;
        ctx.globalAlpha = l.lab;
        ctx.drawImage(spr.ac, l.X - hr, l.Y - hr, hr * 2, hr * 2);
        ctx.fillStyle = rgba(col.ac, 1);
        ctx.beginPath();
        ctx.arc(l.X, l.Y, l.R + 0.8, 0, 6.2832);
        ctx.fill();
        s = 9 + 5 * (1 - l.lab);
        k = 4.5;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(l.X - s, l.Y - s + k); ctx.lineTo(l.X - s, l.Y - s); ctx.lineTo(l.X - s + k, l.Y - s);
        ctx.moveTo(l.X + s - k, l.Y - s); ctx.lineTo(l.X + s, l.Y - s); ctx.lineTo(l.X + s, l.Y - s + k);
        ctx.moveTo(l.X + s, l.Y + s - k); ctx.lineTo(l.X + s, l.Y + s); ctx.lineTo(l.X + s - k, l.Y + s);
        ctx.moveTo(l.X - s + k, l.Y + s); ctx.lineTo(l.X - s, l.Y + s); ctx.lineTo(l.X - s, l.Y + s - k);
        ctx.stroke();
        if (!l.tag) { return; }
        w = Math.ceil(ctx.measureText(l.tag).width) + 12;
        h = 17;
        c = [[l.X - s, l.Y - s - h - 5], [l.X - s, l.Y + s + 5], [l.X + s + 6, l.Y - h / 2], [l.X - s - 6 - w, l.Y - h / 2]];
        t = null;
        c.forEach(function (o) {
          if (t) { return; }
          var inside = o[0] > 4 && o[1] > 4 && o[0] + w < PW - 4 && o[1] + h < PH - 4, free = spots.every(function (z) { return o[0] > z[0] + z[2] + 3 || o[0] + w + 3 < z[0] || o[1] > z[1] + z[3] + 3 || o[1] + h + 3 < z[1]; });
          if (inside && free) { t = o; }
        });
        if (!t) { t = [clamp(c[0][0], 4, PW - w - 4), clamp(c[0][1], 4, PH - h - 4)]; }
        spots.push([t[0], t[1], w, h]);
        ctx.fillStyle = rgba(col.ac, 1);
        rr(t[0], t[1], w, h, 4);
        ctx.fill();
        ctx.fillStyle = rgba(col.ink, 1);
        ctx.fillText(l.tag, t[0] + 6, t[1] + h / 2 + 0.5);
      });
      ctx.globalAlpha = 1;
    }

    /* ---- one loop ---- */
    function wake() { if (!raf && !doc.hidden) { raf = requestAnimationFrame(tick); } }
    function tick(now) {
      raf = 0;
      var dt = last ? Math.min(0.05, (now - last) / 1000) : 1 / 60, go = false;
      last = now;
      if (qMode) { go = qlTick(dt, now) || go; }
      if (on && el && seen) {
        if (!still) { go = wallTick(dt) || go; }
        if (ctx && !(ql && ql.open)) { go = ptsTick(dt, now) || go; } /* the points rest while the quick look is open */
      }
      if (go) { raf = requestAnimationFrame(tick); } else { last = 0; }
    }

    /* ---- quick look ---- */
    var ql = null, qi = 0, qs = { x: 0, v: 0 }, qMode = 0, qT0 = 0, qOpener = null, qLeave = false, qDown = false;
    function qlBuild() {
      ql = doc.createElement("dialog");
      ql.className = "gal ql";
      ql.setAttribute("aria-labelledby", "qlt");
      ql.setAttribute("aria-describedby", "qls");
      ql.innerHTML = '<div class="gal-in ql-in"><div class="ql-top"><span class="ql-lg"></span><div class="ql-hd"><p class="k gal-k ql-k"></p><h2 class="gal-t ql-t" id="qlt"></h2></div>' +
        '<button class="icon-btn gal-x ql-x" type="button" aria-label="' + esc(WL.close) + '">' + icon(IC.close) + '</button></div>' +
        '<div class="ql-body"><p class="ql-sum" id="qls"></p><div class="ql-fan"></div><div class="ql-res"></div></div>' +
        '<div class="ql-nav"><button class="btn ql-p" type="button"><span aria-hidden="true">←</span>' + esc(WL.prev) + '</button>' +
        '<a class="btn btn--pri ql-go" href="#"><span class="ql-gt">' + esc(WL.open) + '</span><span class="ql-ga" aria-hidden="true">' + icon(IC.arrow) + "</span></a>" +
        '<button class="btn ql-n" type="button">' + esc(WL.next) + '<span aria-hidden="true">→</span></button></div><p class="sr ql-live" aria-live="polite"></p></div>';
      doc.body.appendChild(ql);
      ql.addEventListener("close", qlDone);
      ql.addEventListener("cancel", function (e) { e.preventDefault(); qlClose(); });
      ql.addEventListener("pointerdown", function (e) { qDown = e.target === ql; });
      ql.addEventListener("click", function (e) {
        var t = e.target, ph;
        if (t === ql) { if (qDown) { qlClose(); } return; } /* a click on the backdrop, outside the window */
        if (t.closest(".ql-x")) { qlClose(); return; }
        if (t.closest(".ql-p")) { qlStep(-1); return; }
        if (t.closest(".ql-n")) { qlStep(1); return; }
        if (t.closest(".ql-go")) { if (!e.ctrlKey && !e.metaKey && !e.shiftKey && !e.altKey) { qLeave = true; saveWy(); } return; }
        ph = t.closest(".ql-ph");
        if (ph) { $$(".ql-ph", ql).forEach(function (o) { o.classList.toggle("on", o === ph && !o.classList.contains("on")); }); }
      });
      ql.addEventListener("keydown", function (e) {
        if (e.key !== "Tab") { return; }
        var f = $$("button, a[href]", ql).filter(function (b) { return b.offsetParent !== null; }), a = f.indexOf(doc.activeElement);
        if (e.shiftKey && a <= 0) { e.preventDefault(); f[f.length - 1].focus(); } else if (!e.shiftKey && a === f.length - 1) { e.preventDefault(); f[0].focus(); }
      });
    }
    function qlFill(i) {
      var e = list[i], x = e.x, m = x.metrics || [], rows2 = [[SC.role || "Role", x.role], ["Engagement", x.engagement]].filter(function (r) { return r[1]; });
      qi = i;
      $(".ql-lg", ql).innerHTML = logoTile(x.org, "lg", true);
      $(".ql-k", ql).textContent = [x.type, x.period].filter(Boolean).join(" · ");
      $(".ql-t", ql).textContent = x.title;
      $(".ql-sum", ql).textContent = x.summary || "";
      $(".ql-fan", ql).innerHTML = [vis(x, false)].concat(info[i].shots.map(function (s) { return fit(cropSvg(x, s.crop, (SC.closeup || "") + ": " + s.name)); })).map(function (svg) {
        return '<span class="ql-ph">' + svg + "</span>";
      }).join("");
      $(".ql-res", ql).innerHTML = (m.length ? '<h3 class="k ql-h">' + esc(SC.results || "") + '</h3><div class="mets">' + m.map(function (q) { return "<div><b>" + esc(q.v) + "</b><span>" + esc(q.l) + "</span></div>"; }).join("") + "</div>" : "") +
        (rows2.length ? '<dl class="sc-dl ql-dl">' + rows2.map(function (r) { return '<div><dt class="k">' + esc(r[0]) + "</dt><dd>" + esc(r[1]) + "</dd></div>"; }).join("") + "</dl>" : "");
      $(".ql-go", ql).setAttribute("href", "#" + e.f.id + "/" + x.id);
    }
    function qlStep(d) {
      var n = list.length, live = $(".ql-live", ql);
      if (n < 2) { return; }
      qlFill((qi + d + n) % n);
      live.textContent = "";
      setTimeout(function () { live.textContent = fill(SC.live, { n: qi + 1, total: n, title: list[qi].x.title }); }, 30);
      if (reduce) { return; }
      [$(".ql-lg", ql), $(".ql-hd", ql), $(".ql-body", ql)].forEach(function (b, k) {
        if (b.animate) { b.animate([{ opacity: 0, transform: "translateX(" + 16 * d + "px)" }, { opacity: 1, transform: "none" }], { duration: 340, delay: k * 30, easing: "cubic-bezier(.2,.75,.2,1)", fill: "backwards" }); }
      });
    }
    function qlOpen(i, from) {
      if (!ql) { qlBuild(); }
      qOpener = from || null;
      qLeave = false;
      qlFill(i);
      ql.classList.remove("is-out");
      if (!ql.open) { if (ql.showModal) { ql.showModal(); } else { ql.setAttribute("open", ""); } }
      doc.body.classList.add("gal-open");
      ql.scrollTop = 0;
      $(".ql-x", ql).focus();
      if (reduce) { qMode = 0; ql.style.transform = ql.style.opacity = ""; return; }
      /* springs open: from scale .5, rotateX 40deg, 40 px lower and transparent, with 800 px perspective (stiffness 260, damping 15) */
      qs.x = 0;
      qs.v = 0;
      qMode = 1;
      qlTick(0, performance.now());
      wake();
    }
    function qlTick(dt, now) {
      var s, u, e, mv;
      if (!ql || !ql.open) { qMode = 0; return false; }
      if (qMode === 1) {
        mv = spring(qs, 1, 260, 15, dt, 1e-3);
        s = qs.x;
        if (!mv) { qMode = 0; ql.style.transform = ql.style.opacity = ""; return false; }
        ql.style.transform = "perspective(800px) translateY(" + (40 * (1 - s)).toFixed(1) + "px) rotateX(" + (40 * (1 - s)).toFixed(2) + "deg) scale(" + (0.5 + 0.5 * s).toFixed(4) + ")";
        ql.style.opacity = clamp(s, 0, 1).toFixed(3);
        return true;
      }
      if (qMode === 2) { /* closes toward scale .8, rotateX 10deg and transparent */
        u = clamp((now - qT0) / 200, 0, 1);
        e = u * u;
        ql.style.transform = "perspective(800px) rotateX(" + (10 * e).toFixed(2) + "deg) scale(" + (1 - 0.2 * e).toFixed(4) + ")";
        ql.style.opacity = (1 - e).toFixed(3);
        if (u >= 1) { qMode = 0; if (ql.close) { ql.close(); } else { ql.removeAttribute("open"); qlDone(); } return false; }
        return true;
      }
      return false;
    }
    function qlClose(instant) {
      if (!ql || !ql.open || qMode === 2) { return; }
      if (instant || reduce) {
        qMode = 0;
        if (ql.close) { ql.close(); } else { ql.removeAttribute("open"); qlDone(); }
        return;
      }
      qMode = 2;
      qT0 = performance.now();
      ql.classList.add("is-out");
      wake();
    }
    /* after closing (also when the browser closes it on its own): focus goes back to the card, or to the case study it opened */
    function qlDone() {
      var t = null, o = qOpener;
      qMode = 0;
      ql.style.transform = ql.style.opacity = "";
      ql.classList.remove("is-out");
      doc.body.classList.remove("gal-open");
      $(".ql-fan", ql).innerHTML = "";
      if (qLeave) { t = $(".cs-head h2"); } else if (o && o.isConnected) { t = o.tagName === "BUTTON" ? o : el && $('button.wl-card[data-i="' + o.getAttribute("data-i") + '"]', el); }
      qLeave = false;
      qOpener = null;
      if (t) { t.focus({ preventScroll: true }); }
      dirty = true;
      wake();
    }
    /* while the quick look is open, Left and Right change only its project */
    doc.addEventListener("keydown", function (e) {
      if (!ql || !ql.open || qMode === 2 || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey || (e.key !== "ArrowLeft" && e.key !== "ArrowRight")) { return; }
      e.preventDefault();
      e.stopPropagation();
      qlStep(e.key === "ArrowRight" ? 1 : -1);
    }, true);

    /* Back returns to the wall where the visitor left it: its scroll position is kept in the history entry */
    function saveWy() {
      if (!on) { return; }
      try { history.replaceState(Object.assign({}, history.state, { wy: window.pageYOffset }), ""); } catch (e) {}
    }
    function skip() {
      var wk = $("#wk"), pl = wk && $(".plist", wk);
      if (!wk) { return; }
      jump(wk.getBoundingClientRect().top + window.pageYOffset - navH() - 16);
      if (pl) { pl.setAttribute("tabindex", "-1"); pl.focus({ preventScroll: true }); }
    }
    window.addEventListener("scroll", function () {
      if (!on) { return; }
      wake();
      clearTimeout(wyT);
      wyT = setTimeout(saveWy, 200);
    }, { passive: true });
    doc.addEventListener("click", function (e) { if (on && e.target.closest && e.target.closest("a[href]")) { saveWy(); } }, true);
    window.addEventListener("resize", function () {
      if (!on || rzF) { return; }
      rzF = requestAnimationFrame(function () { rzF = 0; if (on) { layout(); wake(); } });
    });
    doc.addEventListener("visibilitychange", function () { if (!doc.hidden) { dirty = true; wake(); } });

    function mount() {
      el = $("#wall");
      if (!el) { return; }
      on = true;
      seen = true;
      head = $(".wl-head", el);
      cv = $(".wl-cv", el);
      ctx = cv && cv.getContext ? cv.getContext("2d") : null;
      if (!still) { pin = $(".wl-pin", el); tilt = $(".wl-tilt", el); rows = $$(".wl-row", el); }
      pool = [];
      list.forEach(function (e) { (e.x.closeups || []).forEach(function (c) { if (c && c.name) { pool.push(c.name); } }); });
      if (!pool.length) { info.forEach(function (f) { f.shots.forEach(function (s) { pool.push(s.name); }); }); }
      L.reps = 0;
      fCard = null;
      fT = 0;
      sf.x = sf.v = sox.x = sox.v = soy.x = soy.v = 0;
      if (ctx) { colors(); }
      layout();
      sp.x = progress(); /* arriving mid-page (Back, reload): the wall starts where the scroll is, without animating there */
      sp.v = 0;
      if (still) { al = 1; }
      el.addEventListener("click", function (e) {
        var t = e.target, c;
        if (t.closest(".wl-skip")) { e.preventDefault(); skip(); return; }
        c = t.closest(".wl-card");
        if (c) { qlOpen(+c.getAttribute("data-i"), c); }
      });
      el.addEventListener("pointermove", function (e) {
        if (e.pointerType === "touch" || !cv) { return; }
        var r = cv.getBoundingClientRect();
        cur = { x: e.clientX - r.left, y: e.clientY - r.top };
        lastMove = performance.now();
        wake();
      }, { passive: true });
      el.addEventListener("pointerleave", function () { cur = null; wake(); });
      /* keyboard focus on a card straightens the wall and brings the card fully into view */
      el.addEventListener("focusin", function (e) {
        var c = e.target.closest && e.target.closest("button.wl-card"), kb = true;
        if (!c || still) { return; }
        try { kb = c.matches(":focus-visible"); } catch (er) {}
        if (!kb) { return; }
        fCard = c;
        fT = 1;
        if (progress() > L.end) { jump(L.top - L.nav + L.end * L.sec); }
        wake();
      });
      el.addEventListener("focusout", function (e) {
        var to = e.relatedTarget;
        if (to && el.contains(to) && to.closest("button.wl-card")) { return; }
        fCard = null;
        fT = 0;
        wake();
      });
      if ("IntersectionObserver" in window) {
        io = new IntersectionObserver(function (en) { seen = en[0].isIntersecting; if (seen) { dirty = true; wake(); } });
        io.observe(el);
      }
      dirty = true;
      wake();
    }
    function unmount() {
      if (io) { io.disconnect(); io = null; }
      on = false;
      el = pin = tilt = head = cv = ctx = null;
      rows = [];
      cur = null;
      fCard = null;
    }
    /* after the page changed: a quick look that opened a case study closes over it; any other one closes at once */
    function after() { if (ql && ql.open) { qlClose(!qLeave); } }
    return {
      html: html, mount: mount, unmount: unmount, after: after,
      leaving: function () { return !!(ql && ql.open && qLeave); },
      active: function () { return on || !!(ql && ql.open); }
    };
  }

  if (page === "work") {
    var wp = $("#workpage"), wc = cats.filter(function (c) { return c.items.length; }), wall = wallKit(), wKey = "";
    if (!wc.length) { wc = cats; }
    /* w: the wall shows for work.html and for a field link (#annotation), never for a project link (#annotation/dashcam) */
    var state = function () {
      var raw = decodeURIComponent(location.hash.replace("#", "")), h = raw.split("/"), f = wc[0], i = 0, known = !raw;
      wc.forEach(function (c) { if (c.id === h[0]) { f = c; known = true; } });
      f.items.forEach(function (it, k) { if (it.id === h[1]) { i = k; } });
      return { f: f, i: i, w: known && !h[1] && hasWall(f) };
    };
    var show = function (again) {
      var s = state(), f = s.f, n = f.items.length, it = f.items[s.i], list, body, key = s.w ? "wall:" + f.id : f.id + "/" + s.i;
      if (again && s.w && key === wKey) { return; }
      /* leaving the wall: the project list stays where it is on screen, or (from the quick look) the case study is shown straight away */
      var leave = wKey.indexOf("wall:") === 0 && !s.w, wk0 = leave ? $("#wk", wp) : null, r0 = wk0 ? wk0.getBoundingClientRect() : null;
      var anchor = r0 && r0.top < window.innerHeight && r0.bottom > 0 ? r0.top : null, fa = doc.activeElement, fh = leave && fa && wp.contains(fa) ? fa.getAttribute("href") : null;
      doc.title = f.label + " | " + p.name;
      var tabs = wc.length < 2 ? "" : '<nav class="filters" aria-label="Fields">' + wc.map(function (c) {
        return '<a class="fbtn" href="#' + esc(c.id) + '"' + (c === f ? ' aria-current="page"' : "") + ">" + esc(c.label) + (c.items.length ? "" : " · soon") + "</a>";
      }).join("") + "</nav>";
      if (n) {
        var pv = f.items[(s.i + n - 1) % n], nx = f.items[(s.i + 1) % n], m0 = it.metrics && it.metrics[0];
        list = f.items.map(function (x, k) {
          return '<a class="pi' + (k === s.i ? " on" : "") + '" href="#' + esc(f.id) + "/" + esc(x.id) + '"' + (k === s.i ? ' aria-current="true"' : "") + ">" + logoTile(x.org, "sm") + "<span><b>" + esc(x.title) + "</b><small>" + esc(x.org) + " · " + esc(x.period) + "</small></span></a>";
        }).join("");
        body = '<article class="cs"><div class="cs-stage"><div class="cs-frame">' + BB + '<div class="viz">' + V[it.visual](true) + '</div></div><span class="flt f1">' + esc(it.type) + "</span>" +
          (m0 ? '<span class="flt f2"><b>' + esc(m0.v) + "</b> " + esc(m0.l) + "</span>" : "") + '<span class="ill k">Illustrative visual</span></div><div class="cs-body">' +
          '<div class="cs-head">' + logoTile(it.org, "lg") + '<div><p class="k"><span>' + esc(it.period) + "</span>" + (it.badge ? '<span class="now">' + esc(it.badge) + "</span>" : "") + '</p><h2 tabindex="-1">' + esc(it.title) + '</h2><p class="meta">' + esc(it.org) + (it.role ? " · " + esc(it.role) : "") + '</p></div></div><span class="cs-cnt k">' + pad2(s.i + 1) + " / " + pad2(n) + "</span>" +
          (it.metrics ? '<div class="mets">' + it.metrics.map(function (m) { return "<div><b>" + esc(m.v) + "</b><span>" + esc(m.l) + "</span></div>"; }).join("") + "</div>" : "") +
          '<dl class="facts glance">' + [["Role", it.role], ["Engagement", it.engagement], ["Period", it.period], ["Data type", it.type]].filter(function (r) { return r[1]; }).map(function (r) { return '<div><dt class="k">' + r[0] + "</dt><dd>" + esc(r[1]) + "</dd></div>"; }).join("") + "</dl>" +
          '<h3 class="cs-h k">The brief</h3><p class="cs-brief">' + esc(it.brief || it.summary) + "</p>" +
          (it.insight ? '<aside class="callout"><span class="k">' + esc(it.insight.title) + "</span><p>" + esc(it.insight.text) + "</p></aside>" : "") +
          '<h3 class="cs-h k">How I worked</h3><ol class="how">' + (it.steps || it.highlights || []).map(function (t) { return "<li>" + esc(t) + "</li>"; }).join("") + "</ol>" +
          (it.edges ? '<h3 class="cs-h k">' + esc(it.edges.title) + '</h3><ul class="checks">' + it.edges.list.map(function (t) { return "<li>" + icon(IC.check) + "<span>" + esc(t) + "</span></li>"; }).join("") + "</ul>" : "") +
          '<h3 class="cs-h k">Skills &amp; tools</h3>' + tagsH(it.tags) +
          (n > 1 ? '<nav class="pnav" aria-label="More projects"><a class="pn" href="#' + esc(f.id) + "/" + esc(pv.id) + '"><span class="k">← Previous</span><b>' + esc(pv.title) + '</b></a><a class="pn r" href="#' + esc(f.id) + "/" + esc(nx.id) + '"><span class="k">Next →</span><b>' + esc(nx.title) + "</b></a></nav>" : "") +
          '<div class="pcta"><p><b>Need data work like this?</b><span>Available for remote, contract-based annotation and AI data work.</span></p><a class="btn" href="index.html#contact">Contact me' + ARROW + "</a></div></div></article>";
      } else {
        list = [1, 2, 3].map(function () { return '<span class="pi ghost"></span>'; }).join("");
        body = '<article class="cs soonpane"><h2>Projects coming soon</h2><p>Projects for this field are on the way.</p></article>';
      }
      var backs = '<a class="back" href="index.html#work"><span aria-hidden="true">←</span> Back to portfolio</a>';
      var rest = tabs + '<div class="wk" id="wk"><div class="plist-wrap"><span class="plist-k k">Projects · ' + pad2(n) + '</span><nav class="plist" aria-label="Projects">' + list + "</nav></div>" + body + '</div><p class="note">' + esc(C.work.note) + "</p>";
      wall.unmount();
      if (s.w) {
        wp.innerHTML = wall.html(f, backs) + '<div class="wrap page wl-next">' + rest + "</div>";
      } else {
        wp.innerHTML = '<div class="wrap page">' + (hasWall(f) ? '<div class="backs">' + backs + '<a class="back" href="#' + esc(f.id) + '">' + icon(IC.grid) + esc(WL.all) + "</a></div>" : backs) +
          pHead("See my work", f.label, f.tagline) + rest + "</div>";
      }
      var on = $(".pi.on", wp), pl = $(".plist", wp), wk = $("#wk", wp), ft;
      if (on && pl && pl.scrollWidth > pl.clientWidth) { pl.scrollLeft = on.offsetLeft - (pl.clientWidth - on.offsetWidth) / 2; }
      if (s.w) {
        /* Back lands where the visitor left the wall; "All projects" and new visits at its top */
        if (again) { jump((history.state && history.state.wy) || 0); }
        wall.mount();
      } else if (leave && wk) {
        if (anchor !== null && !wall.leaving()) { jump(wk.getBoundingClientRect().top + window.pageYOffset - anchor); } else { jump(wk.getBoundingClientRect().top + window.pageYOffset - 96); again = false; }
        if (fh) { ft = $$("a", wp).filter(function (a) { return a.getAttribute("href") === fh; })[0]; if (ft) { ft.focus({ preventScroll: true }); } }
      }
      if (again && !s.w && wk) { window.scrollTo({ top: wk.getBoundingClientRect().top + window.pageYOffset - 96, behavior: reduce ? "auto" : "smooth" }); }
      wall.after();
      wKey = key;
    };
    doc.addEventListener("keydown", function (e) {
      if (wall.active()) { return; } /* the arrow keys change the case study, not while the wall or the quick look is showing */
      var s = state(), n = s.f.items.length, t = e.target;
      if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey || n < 2 || (e.key !== "ArrowLeft" && e.key !== "ArrowRight")) { return; }
      if (t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName))) { return; }
      location.hash = s.f.id + "/" + s.f.items[(s.i + (e.key === "ArrowRight" ? 1 : n - 1)) % n].id;
    });
    /* a hash that names no field (such as #main from "Skip to content") leaves the page as it is */
    window.addEventListener("hashchange", function () {
      var h0 = decodeURIComponent(location.hash.replace("#", "")).split("/")[0];
      if (h0 && !wc.some(function (c) { return c.id === h0; })) { return; }
      show(true);
    });
    show();
  }

  if (page === "education") {
    var Ed = C.education;
    put("pg", '<div class="wrap page">' + pHead("Education", Ed.heading, Ed.tagline) + '<h2 class="sr">Degrees</h2><ol class="tl">' + Ed.degrees.map(function (d) {
      return '<li class="tl-i reveal"><div class="tl-d">' + (d.period ? '<span class="k">' + esc(d.period) + "</span>" : "") + '</div><div class="tl-c"><div class="tl-h"><div><h3>' + esc(d.name) + '</h3><p class="meta">' + esc(d.org) + "</p></div></div>" +
        (d.grade ? '<span class="tag gpa">' + esc(d.grade) + "</span>" : "") + (d.note ? "<p>" + esc(d.note) + "</p>" : "") + "</div></li>";
    }).join("") + '</ol><h2 class="sech">' + accent(Ed.projectsHeading) + '</h2><div class="egrid">' + Ed.projects.map(function (x) {
      return '<article class="card reveal"><p class="k">' + esc(x.period) + " · " + esc(x.org) + "</p><h3>" + esc(x.title) + "</h3><p>" + esc(x.summary) + "</p>" + ptsH(x.highlights) + tagsH(x.tags) + "</article>";
    }).join("") + '</div><h2 class="sech">' + accent(Ed.activitiesHeading) + '</h2><ul class="acts">' + Ed.activities.map(function (a) {
      return '<li class="reveal"><b>' + esc(a.title) + '</b><span class="k">' + esc(a.role) + (a.period ? " · " + esc(a.period) : "") + "</span></li>";
    }).join("") + "</ul></div>");
  }

  if (page === "experience") {
    var X = C.experience;
    var drawX = function (g) {
      var box = $("#xlist");
      var seenOrg = {};
      box.innerHTML = X.items.filter(function (i) { return g === "all" || i.group === g; }).map(function (i) {
        var aid = seenOrg[i.org] ? "" : ' id="x-' + esc(slug(i.org)) + '"';
        seenOrg[i.org] = 1;
        return '<li class="tl-i"' + aid + '><div class="tl-d"><span class="k">' + esc(i.period) + "</span>" + (i.current ? '<span class="now">Current</span>' : "") + '</div><article class="tl-c"><div class="tl-h">' + logoTile(i.org, "md") +
          "<div><h3>" + esc(i.role) + '</h3><p class="meta">' + esc(i.org) + " · " + esc(i.place) + "</p></div></div>" + ptsH(i.points) + tagsH(i.tags) + "</article></li>";
      }).join("");
      swapIn(box);
    };
    put("pg", '<div class="wrap page">' + pHead("Experience", X.heading, X.tagline, X.note ? '<p class="meta pnote">' + esc(X.note) + ' <a href="' + esc(X.noteLink.href) + '">' + esc(X.noteLink.label) + "</a>.</p>" : "") +
      filtersH(X.filters, "Filter roles") + '<h2 class="sr">Roles</h2><ol class="tl" id="xlist"></ol></div>');
    drawX("all");
    bindFilters(drawX);
    /* experience.html#x-<organisation> (from a logo on the home page): scroll to that role and light it up briefly */
    var xTarget = function () {
      var xt = /^#x-[a-z0-9-]+$/.test(location.hash) ? doc.getElementById(location.hash.slice(1)) : null;
      if (!xt) { return; }
      $$(".tl-i.is-target").forEach(function (o) { o.classList.remove("is-target"); });
      void xt.offsetWidth;
      xt.classList.add("is-target");
      setTimeout(function () { xt.scrollIntoView({ block: "center", behavior: reduce ? "auto" : "smooth" }); }, 80);
    };
    xTarget();
    window.addEventListener("hashchange", xTarget);
  }

  if (page === "skills") {
    var S = C.skills, sf = [{ id: "all", label: "All skills" }].concat(S.groups.map(function (g) { return { id: g.id, label: g.label }; }));
    var drawS = function (g) {
      var box = $("#slist");
      box.className = "sgrid";
      box.innerHTML = S.groups.filter(function (x) { return g === "all" || x.id === g; }).map(function (x) {
        return '<section class="sg"><header><h3>' + esc(x.label) + '</h3><span class="k">' + x.list.length + "</span></header>" + tagsH(x.list, "tags--lg") + "</section>";
      }).join("");
      swapIn(box);
    };
    put("pg", '<div class="wrap page">' + pHead("Skills", S.heading, S.tagline) + filtersH(sf, "Filter skills") + '<h2 class="sr">Skill groups</h2><div class="sgrid" id="slist"></div></div>');
    drawS("all");
    bindFilters(drawS);
  }

  if (page === "certs") {
    var Ce = C.certs;
    put("pg", '<div class="wrap page">' + pHead("Credentials", Ce.heading, Ce.tagline) + '<h2 class="sr">Certificates</h2><div class="cgrid">' + Ce.items.map(function (c) {
      return '<article class="cert reveal"><div class="cert-top"><span class="seal">' + icon(IC.seal) + '</span><span class="k">Issued ' + esc(c.issued) + "</span></div><h3>" + esc(c.title) + '</h3><p class="meta">' + esc(c.issuer) + "</p>" +
        (c.about ? '<p class="cdesc">' + esc(c.about) + "</p>" : "") + (c.skills.length ? '<span class="k sk">Skills covered</span>' + tagsH(c.skills) : "") +
        (c.url ? '<a class="btn" href="' + esc(c.url) + '" target="_blank" rel="noopener noreferrer">View credential' + NE + "</a>" : "") + "</article>";
    }).join("") + '</div><div class="cta-row"><a class="btn" href="' + esc(C.contact.linkedin) + '" target="_blank" rel="noopener noreferrer">See all on LinkedIn' + NE + "</a></div></div>");
  }

  /* ---------- footer ---------- */
  var yr = Math.max((C.footer && C.footer.year) || 0, new Date().getFullYear());
  $("#footer").innerHTML = '<div class="wrap foot-in"><div><a class="logo" href="' + base + '#hero">' + logoInner + '</a><p class="meta">© ' + yr + " " + esc(p.name) + " · " + esc(p.location) + '</p></div><button class="btn totop" type="button">Back to top <span aria-hidden="true">↑</span></button></div>';
  $(".totop").addEventListener("click", function () { window.scrollTo({ top: 0, behavior: reduce ? "auto" : "smooth" }); $("#logo").focus({ preventScroll: true }); });

  /* ---------- theme: dark only for now. The light colours stay in css/style.css; to bring the toggle back, restore the
     button in the page headers and a setTheme function here. A choice saved by the old toggle is cleared. ---------- */
  root.setAttribute("data-theme", "dark");
  try { localStorage.removeItem("theme"); } catch (e) {}

  /* ---------- mobile menu ---------- */
  var bg = $("#burger"), menu = $("#menu");
  function setMenu(o) {
    menu.classList.toggle("open", o);
    doc.body.classList.toggle("menu-open", o);
    bg.setAttribute("aria-expanded", o);
    bg.setAttribute("aria-label", o ? "Close menu" : "Open menu");
  }
  bg.addEventListener("click", function () { setMenu(!menu.classList.contains("open")); });
  menu.addEventListener("click", function (e) { if (e.target.closest && e.target.closest("a")) { setMenu(false); } });
  window.addEventListener("resize", function () { if (window.innerWidth > 980 && menu.classList.contains("open")) { setMenu(false); } });
  doc.addEventListener("keydown", function (e) { if (e.key === "Escape" && menu.classList.contains("open")) { setMenu(false); bg.focus(); } });

  /* ---------- light that follows the cursor across project, education and certificate cards ---------- */
  if (window.matchMedia("(hover: hover)").matches) {
    doc.addEventListener("pointermove", function (e) {
      var el = e.target.closest && e.target.closest(".pc,.card,.cert");
      if (!el) { return; }
      var r = el.getBoundingClientRect();
      el.style.setProperty("--mx", (e.clientX - r.left) + "px");
      el.style.setProperty("--my", (e.clientY - r.top) + "px");
    }, { passive: true });
  }

  /* ---------- nav state, reveal-on-scroll, deep links ---------- */
  var navEl = $("#nav");
  function onScroll() { navEl.classList.toggle("scrolled", window.pageYOffset > 8); }
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();
  $$(".reveal").forEach(function (el) {
    var sib = [].filter.call(el.parentNode.children, function (c) { return c.classList.contains("reveal"); }), i = sib.indexOf(el);
    if (i > 0) { el.style.setProperty("--d", (Math.min(i, 5) * 0.07).toFixed(2) + "s"); }
  });
  function reveal(el) { el.classList.add("in"); $$(".stat-v", el).forEach(countUp); }
  if ("IntersectionObserver" in window && !reduce) {
    var io = new IntersectionObserver(function (en) {
      en.forEach(function (x) { if (x.isIntersecting) { reveal(x.target); io.unobserve(x.target); } });
    }, { threshold: 0.12, rootMargin: "0px 0px -6% 0px" });
    $$(".reveal").forEach(function (e) { io.observe(e); });
  } else {
    $$(".reveal").forEach(reveal);
  }
  if (location.hash.length > 1 && page !== "work") {
    var target = doc.getElementById(decodeURIComponent(location.hash.slice(1)));
    if (target) { requestAnimationFrame(function () { target.scrollIntoView(); }); }
  }
  if (location.hash) { window.addEventListener("load", function () { setTimeout(function () { root.style.scrollBehavior = ""; }, 400); }); }
})();
